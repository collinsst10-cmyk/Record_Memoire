/**
 * 심야 승강기 — 화면 그리기(WebGL). 구운 그림(scripts/elevator/scene.py) 위에 사람 그림을 세움
 * 좌표는 m: x 옆 · y 복도 쪽 깊이(0 = 문) · z 높이. 눈은 y = -E, 높이 EH — scene.py 와 같은 값이어야 함
 * 복도는 등마다 그림 한 장이라 등을 따로 끄고 켤 수 있음(light[0..4] 등, light[5] 비상구)
 * 사람은 앞모습 한 장을 꼭짓점 셰이더로 걷게 함(다리 · 팔 · 몸 흔들림), 목 늘이기 · 고개 꺾기도 여기서
 */
window.EV = window.EV || {};
EV.stage = (function () {
  const E = 1.9, EH = 1.5, DW = 1.3, DH = 2.15, M = .07;
  const LY = [1.9, 5.1, 8.3, 11.5, 14.7];
  const V = "?v=1";
  let gl, cv, S = 100, CX = 0, CY = 0, W = 0, H = 0, PR = 1, pHall, pTex, pFig, grid, quad, tex = {}, near = true;
  const st = { light: [1, 1, 1, 1, 1, 1], tint: [1, 1, 1], hall: "hall", cab: 1, door: 0, shake: 0, sx: 0, sy: 0, figs: [], dim: 0, t: 0 };

  const VS = "attribute vec2 p;uniform vec4 r;varying vec2 u;void main(){u=p;gl_Position=vec4(mix(r.xy,r.zw,p),0.,1.);}";
  // 복도: 등 그림은 제곱근으로 저장돼 있어 제곱해서 더함
  const FS_HALL = `precision mediump float;varying vec2 u;uniform sampler2D a0,a1,a2,a3,a4,a5;uniform float l[6];uniform vec3 tint;uniform vec2 px;
    vec3 q(sampler2D s){vec3 c=texture2D(s,u).rgb;return c*c;}
    void main(){vec3 c=(q(a0)*l[0]+q(a1)*l[1]+q(a2)*l[2]+q(a3)*l[3]+q(a4)*l[4])*tint+q(a5)*l[5];
    c*=.92;c=c/(1.+c*.3);gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}`;
  const FS_TEX = "precision mediump float;varying vec2 u;uniform sampler2D a0;uniform vec4 uv;uniform vec4 k;void main(){vec4 c=texture2D(a0,mix(uv.xy,uv.zw,u));gl_FragColor=vec4(c.rgb*k.rgb*c.a,c.a)*k.a;}";
  const VS_FIG = `attribute vec2 p;uniform vec4 r;uniform vec4 rig;uniform vec4 walk;uniform vec4 bend;varying vec2 u;varying float g;
    void main(){float v=p.y,x=p.x-rig.x;float hip=.47,neck=rig.y;u=p;
      float side=smoothstep(-.05,.05,x),sn=walk.x,a=walk.z;
      float leg=clamp(1.-v/hip,0.,1.);float lift=mix(max(0.,sn),max(0.,-sn),side)*a;
      vec2 q=vec2(x,v);
      q.y+=lift*.046*leg;q.x+=x*lift*.1*leg;                                   /* 든 다리는 짧고 조금 크게 보임 */
      float out_=smoothstep(.27,.4,abs(x))*smoothstep(.3,.42,v)*(1.-smoothstep(.5,.78,v));
      q.y+=out_*mix(-sn,sn,side)*.02*a;
      q.y+=abs(walk.y)*.009*a*smoothstep(0.,hip,v);q.x+=sn*.02*a*v;            /* 몸 출렁임 */
      float hd=smoothstep(neck-.012,neck+.012,v);
      q.y+=bend.x*smoothstep(neck-.03,neck+.015,v);                            /* 목 늘이기 */
      float s=sin(bend.y*hd),c=cos(bend.y*hd);vec2 pv=vec2(0.,neck+bend.x);vec2 d=(q-pv)*vec2(rig.z,1.);
      q=mix(q,pv+vec2(d.x*c-d.y*s,d.x*s+d.y*c)/vec2(rig.z,1.),hd);
      q.x+=bend.z*v*v;
      g=v;vec2 o=vec2(q.x*rig.w+.5,q.y);
      gl_Position=vec4(mix(r.xy,r.zw,o),0.,1.);}`;
  const FS_FIG = `precision mediump float;varying vec2 u;varying float g;uniform sampler2D a0;uniform vec4 k;uniform vec4 m;
    void main(){vec4 c=texture2D(a0,vec2(u.x,1.-u.y));vec3 q=c.rgb*c.rgb;float top=mix(.38,1.3,g*g);
    q*=k.rgb*top;q=mix(q,vec3(dot(q,vec3(.3,.6,.1))),m.y);q=q/(1.+q*.38);float a=c.a*k.a*mix(1.,smoothstep(m.x,0.,g),step(.001,m.x));
    gl_FragColor=vec4(pow(q,vec3(.4545))*a,a);}`;
  const FS_BLOB = "precision mediump float;varying vec2 u;uniform vec4 k;void main(){vec2 d=(u-.5)*2.;float a=smoothstep(1.,.1,length(d))*k.a;gl_FragColor=vec4(k.rgb*a,a);}";
  let pBlob;

  function prog(v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p);
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[a] = gl.getUniformLocation(p, a); }
    return { p, u };
  }
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
  function up(name, img) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    tex[name] = t;
  }
  const need = [];
  for (let i = 0; i < 6; i++) need.push(["hall" + i, `img/hall/hall${i}.webp`], ["ruin" + i, `img/hall/ruin${i}.webp`]);
  need.push(["cab", "img/cab.webp"], ["door", "img/door.webp"], ["mid", "img/cab-mid.webp"]);

  async function init(canvas, who, onStep) {
    cv = canvas; gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) throw new Error("webgl");
    setup();
    const all = need.concat(who.map((n) => ["w:" + n, `img/who/${n}.webp`])); let done = 0; const imgs = [];
    await Promise.all(all.map(async ([n, s]) => { const i = await load(s + V); imgs.push([n, i]); up(n, i); onStep && onStep(++done / all.length); }));
    cv.addEventListener("webglcontextlost", (e) => e.preventDefault());
    cv.addEventListener("webglcontextrestored", () => { setup(); imgs.forEach(([n, i]) => up(n, i)); });   // 휴대폰이 뒤로 갔다 오면 그림을 다시 올림
    size(); addEventListener("resize", size);
  }
  function setup() {
    tex = {}; pHall = prog(VS, FS_HALL); pTex = prog(VS, FS_TEX); pFig = prog(VS_FIG, FS_FIG); pBlob = prog(VS, FS_BLOB);
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const g = [], nx = 20, ny = 48;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = i / nx, b = j / ny, c = (i + 1) / nx, d = (j + 1) / ny; g.push(a, b, c, b, a, d, a, d, c, b, c, d); }
    grid = gl.createBuffer(); grid.n = g.length / 2; gl.bindBuffer(gl.ARRAY_BUFFER, grid); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  /** 문이 화면에 꼭 차게: 세로는 폭에, 가로는 높이에 맞춤. 아래는 단추 자리(--pad) */
  function size() {
    W = cv.clientWidth; H = cv.clientHeight; PR = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(W * PR); cv.height = Math.round(H * PR); gl.viewport(0, 0, cv.width, cv.height);
    const wide = W > H, safe = getComputedStyle(document.body), top = parseFloat(safe.paddingTop) || 0, pad = wide ? 0 : (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--pad")) || 130) + (parseFloat(safe.paddingBottom) || 0);
    if (wide) { S = H / (H < 520 ? 2.36 : 2.66); CY = H - S * (H < 520 ? .1 : .12); }
    else { S = Math.min(W / 1.44, (H - pad - top) / 2.62); CY = H - pad - Math.max(0, (H - pad - top - S * 2.62) * .5); }
    CX = W / 2; near = S * PR > 420;
    const b = document.documentElement.style, z = (v) => CY - v * S;
    b.setProperty("--sign-x", CX + "px"); b.setProperty("--sign-y", Math.max(top + 24, z(DH + .265)) + "px"); b.setProperty("--sign-s", Math.max(.55, S / 270)); b.setProperty("--door-l", CX - DW / 2 * S + "px"); b.setProperty("--door-w", DW * S + "px"); b.setProperty("--floor-y", z(0) + "px");
  }
  // 문 평면의 사각형(m) → 화면
  const rect = (x0, z0, x1, z1, k = 1) => { const c = (x, z) => [((CX + (x * k + st.sx) * S) / W) * 2 - 1, 1 - ((CY - ((z - EH) * k + EH + st.sy) * S) / H) * 2]; const a = c(x0, z0), b = c(x1, z1); return [a[0], a[1], b[0], b[1]]; };
  const use = (p, buf) => { gl.useProgram(p.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); };
  const bind = (n, i = 0) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n]); };

  /** 깊이 y 에 있는 것이 받는 빛 */
  function lit(y) {
    let v = 0; for (let i = 0; i < 5; i++) { const d = (y - LY[i]) / 1.25; v += st.light[i] / (1 + d * d); }
    const g = st.light[5] * Math.max(0, 1 - Math.abs(y - 16) / 9) * .16;
    if (y < 1.2) v += st.cab * .5 * Math.min(1, (1.2 - y) / 1.2);                       // 문 앞에서는 엘리베이터 불빛
    return [v * st.tint[0] + .012, v * st.tint[1] + .012 + g, v * st.tint[2] + .014 + g * .3];
  }
  function fig(f) {
    const r = EV.RIG[f.rig || f.who], y = Math.max(-1.62, f.y), k = E / (E + y), h = f.h, w = h * r.w;
    if (!tex["w:" + f.who]) return;
    const L = lit(f.y).map((v) => v * (f.glow || 1.05) * (1 - (f.fade || 0)));
    const box = f.ceil ? [f.x - w / 2, 2.52, f.x + w / 2, 2.52 - h] : [f.x - w / 2, 0, f.x + w / 2, h];
    const one = (z0, z1, a, cut) => {
      use(pFig, grid); bind("w:" + f.who); const u = pFig.u;
      gl.uniform1i(u.a0, 0); gl.uniform4fv(u.r, rect(box[0], z0, box[2], z1, k));
      gl.uniform4f(u.rig, r.c || .5, r.neck || .86, r.w, 1);
      gl.uniform4f(u.walk, Math.sin(f.ph || 0), Math.cos(f.ph || 0), f.step == null ? 1 : f.step, 0);
      gl.uniform4f(u.bend, f.neck || 0, f.tilt || 0, f.lean || 0, 0);
      gl.uniform4f(u.k, L[0], L[1], L[2], a); gl.uniform4f(u.m, cut, f.gray || 0, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, grid.n);
    };
    if (!f.ceil && !f.ghost && f.y > -.1) {
      one(-.01, -h * .96, .3, .62);                                                      // 바닥에 비침
      const q = rect(f.x - .34, -.06, f.x + .34, .05, k); use(pBlob, quad); gl.uniform4fv(pBlob.u.r, q); gl.uniform4f(pBlob.u.k, 0, 0, 0, .8); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    one(box[1], box[3], 1 - (f.clear || 0), 0);
  }
  function pic(name, x0, z0, x1, z1, u0, u1, k) {
    use(pTex, quad); bind(name); gl.uniform1i(pTex.u.a0, 0); gl.uniform4fv(pTex.u.r, rect(x0, z0, x1, z1)); gl.uniform4f(pTex.u.uv, u0, 1, u1, 0); gl.uniform4f(pTex.u.k, k, k, k * .98, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function draw(t) {
    st.t = t; const s = st.shake; st.sx = s ? Math.sin(t * 61) * .012 * s + Math.sin(t * 37) * .01 * s : Math.sin(t * .7) * .0018; st.sy = s ? Math.sin(t * 53) * .014 * s : Math.sin(t * 1.1) * .0022;
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const open = st.door > .004;
    if (open) {
      use(pHall, quad); for (let i = 0; i < 6; i++) { bind(st.hall + i, i); gl.uniform1i(pHall.u["a" + i], i); }
      gl.uniform4fv(pHall.u.r, rect(-DW / 2 - M, DH + M, DW / 2 + M, -M)); gl.uniform1fv(pHall.u.l, st.light); gl.uniform3fv(pHall.u.tint, st.tint); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      st.figs.filter((f) => f.y > 0).sort((a, b) => b.y - a.y).forEach(fig);
    }
    const o = st.door * DW / 2, c = st.cab * 1.25;
    if (st.door < .996) { pic("door", -DW / 2 - o, 0, -o, DH, 0, .5, c); pic("door", o, 0, DW / 2 + o, DH, .5, 1, c); }
    if (W > S * 2.05 || H > S * 2.9) pic("cab", -2.7, -.75, 2.7, 2.85, 0, 1, c);
    pic("mid", -1.05, -.75, 1.05, 2.85, 0, 1, c);
    if (open) st.figs.filter((f) => f.y <= 0).sort((a, b) => b.y - a.y).forEach(fig);
  }
  return { init, draw, st, size, LY };
})();
