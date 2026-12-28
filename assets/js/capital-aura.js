/* CAPITAL 장기전 단계별 판 배경 — 흐르는 빛 (사용자 2026-12-22 「카드게임 다 찾아보고 학습하고 와」)
 * 바탕은 어둡게, 빛은 가장자리에만: 호황기(data-tone 1) = 남보라 밤 → 금빛 노을, 과열기(2) = 검보라 → 진홍 열기.
 * 작은 캔버스(384 × 192)를 1초에 24번만 그려 늘려 보여 줌 — 저절로 부드러운 빛이 되고 휴대폰에 부담이 적음.
 * 성장기 · 화면을 떠남 · 다른 앱으로 가면 멈춤, 움직임 줄이기면 한 장만. WebGL 이 없으면 capital-map.css 의 배경색 그대로. */
(function (JJ) {
  "use strict";
  const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float;
uniform vec2 r; uniform float t, h;   // h: 0 호황기 → 1 과열기
float n2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(n2(i),n2(i+vec2(1.,0.)),f.x),mix(n2(i+vec2(0.,1.)),n2(i+vec2(1.,1.)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.6+ns(p*2.03+7.1)*.28+ns(p*4.1+3.7)*.12; }
vec3 pal(float x,vec3 a,vec3 b,vec3 c,vec3 d){ return x<.35?mix(a,b,smoothstep(0.,.35,x)):x<.7?mix(b,c,smoothstep(.35,.7,x)):mix(c,d,smoothstep(.7,1.,x)); }
void main(){
  vec2 u=gl_FragCoord.xy/r, q=vec2(u.x*r.x/r.y,u.y);
  float s=t*mix(.05,.11,h);
  vec2 w=vec2(fb(q*1.3+vec2(s,-s*.6)),fb(q*1.3+vec2(-s*.7,s)+5.2));
  float f=fb(q*vec2(.8,1.1)+w*.9+vec2(s*.5,mix(s*.3,-s*1.2,h)));
  float fold=.5+.5*sin((q.x*.9+f*3.4+w.x*1.6)*3.1+s*2.);                        // 비단 결처럼 이어지는 부드러운 명암
  float d=mix(1.-u.y,u.y,h)+(f-.5)*mix(.1,.2,h);                                          // 빛이 나오는 쪽 끝에서의 거리(호황기 위 · 과열기 아래)
  float side=exp(-max(d,0.)*mix(3.9,4.2,h));
  float edge=smoothstep(.6,1.25,length((u-.5)*vec2(1.9,1.5)));
  float x=clamp(side*(mix(.66,.6,h)+mix(.13,.26,h)*fold)+edge*(.16+.14*fold)+(f-.4)*.12+.03,0.,1.);
  vec3 g=pal(x,vec3(.035,.075,.170),vec3(.095,.150,.270),vec3(.520,.400,.190),vec3(1.,.860,.520));
  vec3 e=pal(x,vec3(.058,.030,.096),vec3(.250,.036,.150),vec3(.720,.110,.120),vec3(1.,.500,.200));
  vec3 c=mix(g,e,h);
  c+=(n2(gl_FragCoord.xy+fract(t))-.5)/200.;
  gl_FragColor=vec4(c,1.);
}`;
  let gl = null, cv = null, loc = null, raf = 0, last = 0, heat = 0, t0 = 0;
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches || !!(JJ.capitalCalm && JJ.capitalCalm.low());   // 그래픽 「낮음」(capital-calm.js)도 멈춘 그림
  const tone = () => { const l = cv && cv.closest(".cap-play"); return l ? l.dataset.tone : ""; };

  function setup(canvas) {
    cv = canvas; gl = null;
    const c = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
    if (!c) return;
    const sh = (type, src) => { const o = c.createShader(type); c.shaderSource(o, src); c.compileShader(o); return o; };
    const pr = c.createProgram();
    c.attachShader(pr, sh(c.VERTEX_SHADER, VS)); c.attachShader(pr, sh(c.FRAGMENT_SHADER, FS)); c.linkProgram(pr);
    if (!c.getProgramParameter(pr, c.LINK_STATUS)) return;
    c.useProgram(pr);
    c.bindBuffer(c.ARRAY_BUFFER, c.createBuffer());
    c.bufferData(c.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), c.STATIC_DRAW);
    const at = c.getAttribLocation(pr, "p");
    c.enableVertexAttribArray(at); c.vertexAttribPointer(at, 2, c.FLOAT, false, 0, 0);
    loc = { r: c.getUniformLocation(pr, "r"), t: c.getUniformLocation(pr, "t"), h: c.getUniformLocation(pr, "h") };
    heat = tone() === "2" ? 1 : 0;
    gl = c; t0 = performance.now();
  }
  function paint(now) {
    gl.viewport(0, 0, cv.width, cv.height);
    gl.uniform2f(loc.r, cv.width, cv.height); gl.uniform1f(loc.t, (now - t0) / 1000 + 20); gl.uniform1f(loc.h, heat);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now) {
    raf = 0;
    if (!cv || !cv.isConnected || !gl || gl.isContextLost()) { cv = gl = null; return; }
    const k = tone();
    if ((k !== "1" && k !== "2") || document.hidden) return;   // 다시 필요해지면 run 이 켬
    if (now - last >= 41) {
      const goal = k === "2" ? 1 : 0;
      heat = still() ? goal : heat + Math.max(-.04, Math.min(.04, goal - heat));
      last = now; paint(now);
    }
    if (!still()) raf = requestAnimationFrame(loop);
  }
  function run(layer) {
    const c = layer.querySelector("canvas[data-aura]");
    if (!c) return;
    if (c !== cv) setup(c);
    if (gl && !raf) raf = requestAnimationFrame(loop);
  }
  document.addEventListener("visibilitychange", () => { if (!document.hidden && gl && !raf) raf = requestAnimationFrame(loop); });
  JJ.capitalAura = { run };
})(window.JJ = window.JJ || {});
