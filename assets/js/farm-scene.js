/**
 * 조안이네 농장 — 입체 화면 (three.js, 이 화면을 열 때만 assets/vendor/three 에서 불러옴)
 * ---------------------------------------------------------
 * 모형은 assets/farm/models.bin (scripts/farm/ 의 Blender 코드로 만든 것 — 그늘은 색에 구워져 있음). 여기서는 놓고 · 비추고 · 움직이기만 함
 * 농장 상태를 저장하지 않음: views/farm.js 가 sync(상태) 로 알려 주면 바뀐 것만 고침
 *   create(canvas, { me, onTap(무엇), onPaint(밭 번호), onReady }) → { sync, act, fx, setPlace, setEdit, center, stop … }
 * 계절 · 낮밤은 실제 한국 시각을 따라감. 그림자는 무언가 바뀔 때만 다시 그림(휴대폰 배터리)
 */
window.JJ = window.JJ || {};
JJ.farmScene = (function () {
  const E = JJ.farmEngine;
  const V = "?v=20261223-farm6";
  const GAP = 1.25;
  const CELLS = E.CELLS;
  const plotAt = (i) => [-2.1 + GAP * CELLS[i][1], -1.4 + GAP * CELLS[i][0]];
  const AT = { house: [-5.6, -5.7], coop: [6.6, -7.05], board: [-.9, -4.3], mail: [-3, -3.55], pond: [-6.35, 3.05], kitchen: [-.55, -6.75], florist: [7.15, -1.7], bistro: [7, 4.05], knithut: [-7.15, -1.1], visitor: [.75, -4], five: [-4.35, 3.6], fish: [-4.65, 2.55], porch: [[-4.55, -3.3], [-5.15, -3.05]] };
  const HIVES = [[6.5, .75], [7.7, 1.05]];
  const FACE = Math.PI / 4;   // 작물 얼굴이 카메라를 보게
  const PEN = [2.4, -7.7, 7.9, -4.5];
  const FRUIT_AT = [[-.5, 1.2, .4], [.52, 1.24, .32], [-.3, 1.88, .3], [.34, 1.82, .26], [.02, 1.0, .58]];   // 열매 자리 — scripts/farm/home.py 와 같게
  const FIND = { acorn: "acorn", pinecone: "pinecone", feather: "feather", shell: "shell", clover: "find_clover" };
  const BOX = [-5, -2.2];   // 오늘의 선물 상자 자리(집 앞)

  let lib = null, onLoad = null;
  // 모형 파일을 받는 만큼 알려 줌(불러오기 막대) — 크기를 모르거나 조각으로 못 읽는 브라우저는 한 번에 받음
  async function slurp(r) {
    const all = Number(r.headers.get("content-length")) || 0;
    if (!all || r.headers.get("content-encoding") || !r.body || !r.body.getReader) return r.arrayBuffer();
    const rd = r.body.getReader(), out = new Uint8Array(all); let n = 0;
    for (;;) { const x = await rd.read(); if (x.done) break; if (n + x.value.length > all) throw new Error("models"); out.set(x.value, n); n += x.value.length; if (onLoad) onLoad(n / all); }
    if (n !== all) throw new Error("models");
    return out.buffer;
  }
  const grab = (f) => fetch("assets/farm/" + f + V).then((r) => { if (!r.ok) throw new Error("models"); return slurp(r); });
  // 눌러 담은 파일(약 4.8MB)을 먼저 받아서 풀고, 풀 수 없는 브라우저 · 실패하면 원본(8.5MB)을 받음
  async function models() {
    if (window.DecompressionStream && window.Blob && Blob.prototype.stream) {
      try {
        const buf = await grab("models.bin.gz"), u = new Uint8Array(buf);
        if (u[0] !== 0x1f || u[1] !== 0x8b) return buf;   // 서버가 이미 풀어서 준 경우
        return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
      } catch (e) { console.warn("농장 모형: 원본으로 다시 받음", e); if (onLoad) onLoad(0); }
    }
    return grab("models.bin");
  }
  function load() {
    if (lib) return lib;
    lib = (async () => {
      const [T, buf] = await Promise.all([
        import(new URL("assets/vendor/three/three.module.min.js", document.baseURI).href),
        models(),
      ]);
      return { T, G: unpack(T, buf) };
    })();
    lib.catch(() => { lib = null; });
    return lib;
  }
  // kit.py 의 pack 과 짝
  function unpack(T, buf) {
    const n = new DataView(buf).getUint32(0, true), base = 4 + n;
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    const lin = new Uint16Array(256);
    for (let i = 0; i < 256; i++) { const c = i / 255; lin[i] = Math.round((c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)) * 65535); }
    const out = {};
    Object.keys(head).forEach((k) => {
      const h = head[k], o = base + h.o, v = h.v;
      const P = new Uint16Array(buf, o, v * 4), N = new Int8Array(buf, o + v * 8, v * 4), C = new Uint8Array(buf, o + v * 12, v * 4), I = new Uint16Array(buf, o + v * 16, h.i);
      const pos = new Float32Array(v * 3), nor = new Int8Array(v * 4), col = new Uint16Array(v * 4);
      for (let i = 0; i < v; i++) {
        for (let j = 0; j < 3; j++) { pos[i * 3 + j] = h.lo[j] + P[i * 4 + j] / 65535 * h.sz[j]; col[i * 4 + j] = lin[C[i * 4 + j]]; }
        col[i * 4 + 3] = C[i * 4 + 3] * 257;
        nor.set(N.subarray(i * 4, i * 4 + 4), i * 4);
      }
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(pos, 3));
      g.setAttribute("normal", new T.BufferAttribute(nor, 4, true));
      g.setAttribute("color", new T.BufferAttribute(col, 4, true));
      const sway = new Float32Array(v); for (let i = 0; i < v; i++) sway[i] = Math.max(0, N[i * 4 + 3] / 127);
      g.setAttribute("aSway", new T.BufferAttribute(sway, 1));
      g.setIndex(new T.BufferAttribute(I, 1));
      g.computeBoundingSphere(); g.computeBoundingBox();
      out[k] = g;
    });
    return out;
  }

  /* 하루의 빛: [시각, 하늘 위, 하늘 아래, 햇빛 색, 햇빛 세기, 둘레 빛 색, 둘레 세기, 등불] — 밤도 어둡지 않게 */
  const SKY = [
    [0,    "#5B78AE", "#A9BFE3", "#C9DAFF", 1.5, "#B4C5F0", 1.9, 1],
    [5,    "#6B84B8", "#D9C6DC", "#D8DCFF", 1.3,  "#B4C1E6", 1.75, 1],
    [6.8,  "#A9C7EC", "#FFDCC4", "#FFD3A6", 2.1,  "#D9DDF2", 1.8,  .4],
    [9,    "#9CCBF2", "#E8F6FF", "#FFF0D2", 2.75, "#DCEBFA", 1.9,  0],
    [15,   "#9CCBF2", "#EAF7FF", "#FFEFCB", 2.75, "#DCEBFA", 1.9,  0],
    [17.3, "#A5B9E6", "#FFD0A8", "#FFC48A", 2.6, "#E8DCEC", 1.85, .45],
    [18.6, "#7F8FCB", "#F6B7B0", "#FFC3A0", 2.1, "#CFC8EC", 1.9, .9],
    [20,   "#5674B0", "#B3C4E8", "#C9DAFF", 1.55,  "#B4C5F0", 1.9, 1],
    [24,   "#5B78AE", "#A9BFE3", "#C9DAFF", 1.5, "#B4C5F0", 1.9, 1],
  ];
  const SEASON = (m) => (m === 12 || m < 3 ? "winter" : m < 6 ? "spring" : m < 9 ? "summer" : "autumn");
  const rng = (s) => () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);

  async function create(canvas, o) {
    onLoad = o.onLoad || null;
    const { T, G } = await load(); onLoad = null;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clock = o.now || (() => Date.now());
    const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(22, 1, 5, 120);
    const season = o.season || SEASON(E.month(clock()));
    const uni = { uT: { value: 0 }, uSnow: { value: season === "winter" ? 1 : 0 }, uGlow: { value: 0 }, uLeaf: { value: new T.Vector3(1, 1, 1) }, uRim: { value: new T.Color(0, 0, 0) } };
    if (season === "autumn") uni.uLeaf.value.set(2.2, .82, .45);
    if (season === "spring") uni.uLeaf.value.set(1.12, 1.08, .9);
    if (season === "winter") uni.uLeaf.value.set(.9, .95, 1.05);
    const leafC = uni.uLeaf.value.clone();

    /* ---------- 재질: 흔들림 · 눈 쌓임 · 계절 잎 색 · 밤 등불 ---------- */
    function clay(opt) {
      const k = Object.assign({ snow: 1 }, opt);
      const m = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0 });
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uni);
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\nattribute float aSway; uniform float uT; varying float vUp;")
          .replace("#include <begin_vertex>", `#include <begin_vertex>
            vec4 wp0 = modelMatrix * vec4(0.,0.,0.,1.);
            #ifdef USE_INSTANCING
              wp0 = modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.);
            #endif
            float w = sin(uT * 1.3 + wp0.x * .55 + wp0.z * .4 + position.y) + .5 * sin(uT * 2.7 + wp0.x * 1.7 + position.x * 3.);
            transformed.x += aSway * w * .035; transformed.z += aSway * w * .022;`)
          .replace("#include <defaultnormal_vertex>", `#include <defaultnormal_vertex>
            vec3 nW = objectNormal;
            #ifdef USE_INSTANCING
              nW = mat3(instanceMatrix) * nW;
            #endif
            vUp = normalize(mat3(modelMatrix) * nW).y;`);
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uSnow; uniform float uGlow; uniform vec3 uLeaf; uniform vec3 uRim; varying float vUp;")
          .replace("#include <color_fragment>", `diffuseColor.rgb *= vColor.rgb; diffuseColor.a = 1.;
            float leafy = step(.3, vColor.a) * step(vColor.a, .7), glowy = step(vColor.a, .3);
            diffuseColor.rgb *= mix(vec3(1.), uLeaf, leafy);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.93,.96,1.), uSnow * ${k.snow.toFixed(2)} * smoothstep(.45, .8, vUp) * (1. - glowy) * .92);`)
          .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vec3(1.,.82,.5) * glowy * uGlow * .85;")
          // 겉면 느낌은 색의 알파 칸에: 반들반들(과일 · 도자기 · 눈동자) · 보송보송(털 · 천) · 보통. 가장자리에는 하늘빛이 살짝 감돔
          .replace("#include <roughnessmap_fragment>", "float glossy = step(.86, vColor.a) * step(vColor.a, .95), fuzzy = step(.74, vColor.a) * step(vColor.a, .86);\nfloat roughnessFactor = mix(mix(.74, .26, glossy), .95, fuzzy);")
          .replace("#include <opaque_fragment>", `float rimF = pow(1. - saturate(dot(normalize(normal), normalize(vViewPosition))), 3.);
            outgoingLight += uRim * rimF * (.35 + .65 * saturate(vUp)) * mix(.5, 1.25, fuzzy) * (1. - glowy);
            #include <opaque_fragment>`);
      };
      m.customProgramCacheKey = () => "clay2" + k.snow;
      return m;
    }
    const mat = clay(), warm = clay({ snow: 0 }), dirt = clay({ snow: .0 }), wet = clay({ snow: 0 });
    wet.color.set("#8C7A78");
    const mesh = (k, m, cast) => { const x = new T.Mesh(G[k], m || mat); x.castShadow = cast !== false; x.receiveShadow = true; return x; };
    const put = (x, px, pz, r, s) => { x.position.set(px, 0, pz); if (r) x.rotation.y = r; if (s) x.scale.setScalar(s); scene.add(x); return x; };

    /* ---------- 빛 ---------- */
    const hemi = new T.HemisphereLight("#fff", "#C7B79B", 1.9); scene.add(hemi);
    const sun = new T.DirectionalLight("#fff", 2.6);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .035;
    Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
    scene.add(sun, sun.target);
    const c1 = new T.Color(), c2 = new T.Color();
    let sky = "", night = 0;
    function light() {
      if (room && room.on) return;
      const d = new Date(clock() + 9 * 3600000);
      const h = o.hour != null ? o.hour : d.getUTCHours() + d.getUTCMinutes() / 60;
      let i = 0; while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++;
      const a = SKY[i], b = SKY[i + 1], t = (h - a[0]) / (b[0] - a[0]);
      const mix = (k) => c1.set(a[k]).lerp(c2.set(b[k]), t);
      const num = (k) => a[k] + (b[k] - a[k]) * t;
      const css = `linear-gradient(180deg, #${mix(1).getHexString()} 0%, #${mix(2).getHexString()} 78%)`;
      if (css !== sky) { sky = css; canvas.style.background = css; o.onSky && o.onSky("#" + mix(1).getHexString()); }
      sun.color.copy(mix(3)); sun.intensity = num(4) * (wx === "rain" ? .45 : 1);
      hemi.color.copy(mix(5)); hemi.intensity = num(6) * .62 * (wx === "rain" ? .82 : 1);
      night = num(7); uni.uGlow.value = night;
      // 해는 왼쪽 위에서 — 아침 · 저녁에는 그림자가 길어짐
      const day = Math.max(0, Math.min(1, (h - 6) / 13)), lean = Math.abs(day - .5) * 2;
      sun.position.set(-9 + day * 5, 17 - lean * 5, 9 - day * 3);
      skyLight(mix(1).clone(), mix(2).clone(), sun.color, sun.intensity, night);
      renderer.shadowMap.needsUpdate = true;
    }

    /* ---------- 하늘빛(주변광): 시간에 맞는 작은 하늘을 그려 온 농장에 비춤 — 반들반들한 곳에 하늘이 어림 ---------- */
    const pmrem = new T.PMREMGenerator(renderer), skyU = { uTop: { value: new T.Color() }, uHor: { value: new T.Color() }, uLow: { value: new T.Color() }, uSun: { value: new T.Vector3(0, 1, 0) }, uSunC: { value: new T.Color() } };
    const skyScene = new T.Scene(); skyScene.add(new T.Mesh(new T.SphereGeometry(10, 24, 16), new T.ShaderMaterial({ side: T.BackSide, uniforms: skyU,
      vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
      fragmentShader: `uniform vec3 uTop, uHor, uLow, uSun, uSunC; varying vec3 vD;
        void main(){ vec3 d = normalize(vD); vec3 c = d.y > 0. ? mix(uHor, uTop, pow(d.y, .6)) : mix(uHor, uLow, pow(-d.y, .45));
          c += uSunC * (pow(max(dot(d, uSun), 0.), 90.) * 5. + pow(max(dot(d, uSun), 0.), 6.) * .35); gl_FragColor = vec4(c, 1.); }` })));
    let envRT = null, envKey = "";
    function skyLight(top, hor, sunC, sunI, nightK) {
      const key = [top.getHexString(), hor.getHexString(), Math.round(sun.position.x * 2), Math.round(sun.position.y * 2)].join();
      if (key === envKey) return; envKey = key;
      skyU.uTop.value.copy(top).convertSRGBToLinear(); skyU.uHor.value.copy(hor).convertSRGBToLinear().lerp(new T.Color(1, 1, 1), .25);
      skyU.uLow.value.set(season === "winter" ? "#B9C3CC" : season === "autumn" ? "#7C7648" : "#66784F").multiplyScalar(1 - nightK * .55);
      skyU.uSun.value.copy(sun.position).normalize(); skyU.uSunC.value.copy(sunC).multiplyScalar(sunI / 2.6);
      const old = envRT; envRT = pmrem.fromScene(skyScene, .02, 1, 30); scene.environment = envRT.texture; scene.environmentIntensity = .5; Object.values(rooms || {}).forEach((x) => { x.scene.environment = envRT.texture; }); if (old) old.dispose();
      uni.uRim.value.copy(hor).convertSRGBToLinear().multiplyScalar(.2 - nightK * .08);
    }
    /* ---------- 마무리: 위아래를 살짝 흐려 작은 모형처럼(틸트 시프트) + 가장자리 어둡게. 지원하지 않는 기기는 그대로 그림 ---------- */
    let post = (() => {
      if (!(renderer.capabilities.isWebGL2 && (renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float")))) return null;
      const rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: window.matchMedia("(pointer: coarse)").matches ? 2 : 4 });   // 휴대폰 · 태블릿은 메모리를 아낌
      const m = new T.ShaderMaterial({ depthTest: false, depthWrite: false, blending: T.NoBlending, uniforms: { tD: { value: rt.texture }, uPx: { value: new T.Vector2() }, uBlur: { value: 0 } },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
        fragmentShader: `uniform sampler2D tD; uniform vec2 uPx; uniform float uBlur; varying vec2 vUv;
          void main(){
            float r = smoothstep(.24, .5, abs(vUv.y - .5)) * uBlur; vec4 s = texture2D(tD, vUv);
            if (r > .3) { for (int i = 0; i < 12; i++) { float a = float(i) * 2.399963, q = sqrt((float(i) + .5) / 12.); s += texture2D(tD, vUv + vec2(cos(a), sin(a)) * q * r * uPx); } s /= 13.; }
            vec3 c = s.rgb / max(s.a, 1e-4); vec2 v = (vUv - .5) * vec2(1.05, .9); c *= 1. - .16 * smoothstep(.3, .75, dot(v, v) * 2.);
            gl_FragColor = vec4(c, s.a);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor.rgb *= gl_FragColor.a;
          }` });
      const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; const qs = new T.Scene(); qs.add(q); const qc = new T.Camera();
      return { rt, size(w, h, pr) { rt.setSize(Math.round(w * pr), Math.round(h * pr)); m.uniforms.uPx.value.set(1 / (w * pr), 1 / (h * pr)); m.uniforms.uBlur.value = (reduce || tier > 1 ? 0 : 3.2) * pr; },
        draw(sc) { renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); renderer.setRenderTarget(null); renderer.render(qs, qc); },
        // 이 기기가 정말 그릴 수 있는지: 그림판이 온전한지 한 번 확인
        ok() { const gl = renderer.getContext(); renderer.setRenderTarget(rt); const st = gl.checkFramebufferStatus(gl.FRAMEBUFFER); renderer.setRenderTarget(null); return st === gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost(); }, stop() { rt.dispose(); m.dispose(); } };
    })();
    // 마무리 효과를 못 그리는 기기(그림판 미지원 · 셰이더 오류)는 효과 없이 바로 그림 — 농장이 안 보이는 일이 없게
    let postSeen = false, postBad = false;
    const plain = () => { if (!post) return; try { post.stop(); } catch (e) {} post = null; renderer.setRenderTarget(null); };
    renderer.debug.onShaderError = (gl, prog, vs, fs) => { postBad = true; console.error("농장 셰이더 오류", gl.getProgramInfoLog(prog), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs)); };
    const paintAll = () => {
      const sc = room && room.on ? room.scene : scene;
      if (post) {
        try { post.draw(sc); if (!postSeen) { postSeen = true; if (!post.ok()) postBad = true; } } catch (e) { console.error(e); postBad = true; }
        if (postBad) { plain(); renderer.render(sc, cam); }
      } else renderer.render(sc, cam);
    };

    /* ---------- 섬 ---------- */
    const R = 9.3, rr = 2.6;
    function island() {
      const sh = new T.Shape();
      sh.moveTo(-R + rr, -R); sh.lineTo(R - rr, -R); sh.quadraticCurveTo(R, -R, R, -R + rr); sh.lineTo(R, R - rr); sh.quadraticCurveTo(R, R, R - rr, R);
      sh.lineTo(-R + rr, R); sh.quadraticCurveTo(-R, R, -R, R - rr); sh.lineTo(-R, -R + rr); sh.quadraticCurveTo(-R, -R, -R + rr, -R);
      const pondPath = new T.Path();
      const blob = (a, s) => { const q = 1 + .09 * Math.sin(a * 2 + .6) + .06 * Math.sin(a * 3); return [AT.pond[0] + Math.cos(a) * 1.42 * q * s, AT.pond[1] + Math.sin(a) * 1.72 * q * s]; };
      for (let i = 0; i <= 40; i++) { const p = blob(-i / 40 * Math.PI * 2, 1); i ? pondPath.lineTo(p[0], -p[1]) : pondPath.moveTo(p[0], -p[1]); }
      sh.holes.push(pondPath);
      const top = new T.ShapeGeometry(sh, 10); top.rotateX(-Math.PI / 2);
      const uv = top.attributes.uv, p = top.attributes.position;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + R) / (2 * R), 1 - (p.getZ(i) + R) / (2 * R));
      const tex = new T.CanvasTexture(paintGround(blob)); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
      const g = new T.Mesh(top, new T.MeshStandardMaterial({ map: tex, roughness: .96, metalness: 0 })); g.receiveShadow = true; scene.add(g);
      // 옆면: 풀 → 흙이 둥글게 말려 들어감
      const edge = sh.getPoints(12), prof = [[0, 0], [.1, -.07], [.13, -.2], [.06, -.36], [-.12, -.44], [-.2, -.9], [-.75, -1.7], [-1.9, -2.5], [-4.2, -3.1]];
      const n = edge.length - 1, vs = [], cs = [], id = [];
      const winter = season === "winter", gr = new T.Color(winter ? "#DFE9EC" : season === "autumn" ? "#B9B45E" : "#8DBF63"), so = new T.Color("#A67C58"), dk = new T.Color("#80604D");
      prof.forEach(([d, y], k) => { for (let i = 0; i < n; i++) {
        const a = edge[(i + n - 1) % n], b = edge[(i + 1) % n], q = edge[i]; let nx = b.y - a.y, ny = -(b.x - a.x); const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
        const sgn = nx * q.x + ny * q.y > 0 ? 1 : -1, bump = k > 4 ? .25 * Math.sin(i * .9) + .15 * Math.sin(i * 2.3) : k > 2 && k < 5 ? .06 * Math.sin(i * 2.1) : 0;
        vs.push(q.x + sgn * nx * (d + bump), y + (k === 3 || k === 4 ? .07 * Math.sin(i * 1.7) : 0), -(q.y + sgn * ny * (d + bump)));
        const c = k < 4 ? gr : k < 6 ? so : dk; cs.push(c.r, c.g, c.b);
      } });
      for (let k = 0; k < prof.length - 1; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; id.push(a, a + n, b, b, a + n, b + n); }
      const sg = new T.BufferGeometry(); sg.setAttribute("position", new T.Float32BufferAttribute(vs, 3)); sg.setAttribute("color", new T.Float32BufferAttribute(cs, 3)); sg.setIndex(id); sg.computeVertexNormals();
      const side = new T.Mesh(sg, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .95, metalness: 0 })); scene.add(side);
      // 연못: 안쪽 벽 + 물
      const wv = [], wi = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, u = blob(a, 1), w = blob(a, .93); wv.push(u[0], 0, u[1], w[0], -.3, w[1]); if (i < 40) wi.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
      const wg = new T.BufferGeometry(); wg.setAttribute("position", new T.Float32BufferAttribute(wv, 3)); wg.setIndex(wi); wg.computeVertexNormals();
      scene.add(new T.Mesh(wg, new T.MeshLambertMaterial({ color: "#C9B48C", side: T.DoubleSide })));
      const water = new T.Mesh(new T.CircleGeometry(1.75, 40), new T.ShaderMaterial({
        uniforms: { uT: uni.uT, uIce: uni.uSnow, uGlow: uni.uGlow },
        vertexShader: "varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }",
        fragmentShader: `varying vec2 p; uniform float uT, uIce, uGlow;
          void main(){ float d = length(p) / 1.75, a = atan(p.y, p.x);
          vec3 c = mix(vec3(.25,.56,.78), vec3(.56,.86,.88), smoothstep(.15,1.,d));            // 가운데는 깊고 가장자리는 얕게
          float r = sin(p.x * 7. + uT * .9 + sin(p.y * 5. + uT * .7) * 1.4) * sin(p.y * 8. - uT * .6 + p.x * 2.);
          float r2 = sin(p.x * 13. - uT * 1.3 + sin(p.y * 9. + uT) * 1.2) * sin(p.y * 15. + uT * 1.1 + p.x * 3.);
          c += smoothstep(.7,.95,r) * .13 + smoothstep(.9,1.,r2) * .5 * (1. - uGlow * .6);    // 물결 · 햇빛 반짝임
          c = mix(c, vec3(.93,.98,1.), smoothstep(.86,.93, d + .035 * sin(a * 9. + uT * 1.2) + .02 * sin(a * 17. - uT)) * .75); // 가장자리 물거품
          c = mix(c, vec3(.83,.92,.97) + .04 * r, uIce * .75); c *= mix(vec3(1.), vec3(.55,.66,.95), uGlow);
          gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>
          }`.replace("#include", "\n#include"),
      }));
      water.rotation.x = -Math.PI / 2; water.scale.y = 1.12; water.position.set(AT.pond[0], -.13, AT.pond[1]); scene.add(water);
      const rnd = rng(5);
      for (let i = 0; i < 13; i++) { const b = blob(i / 13 * Math.PI * 2 + rnd() * .2, 1.06); put(mesh("rock"), b[0], b[1], rnd() * 6, .6 + rnd() * .5); }
      if (season !== "winter") [[-6.9, 2.6, 0, 1], [-5.8, 3.6, 2, .85], [-6.6, 4.1, 4, .7]].forEach(([x, z, r, s]) => { put(mesh("lily", mat, false), x, z, r, s).position.y = -.12; });
    }
    // 땅 그림: 풀결 · 클로버 · 들꽃 점, 가장자리가 살아 있는 흙길 · 자갈, 건물 아래 그늘까지 한 장에
    function paintGround(blob) {
      const S = 2048, c = document.createElement("canvas"); c.width = c.height = S; const g = c.getContext("2d"), k = S / (2 * R), X = (v) => (v + R) * k;
      const pal = { spring: ["#9CCB78", "#B2D98C", "#86BA66"], summer: ["#8FC46A", "#A4D17C", "#79B25B"], autumn: ["#C2BA68", "#D2C97E", "#AAA254"], winter: ["#E3ECEF", "#F2F7F9", "#CDDBE1"] }[season], winter = season === "winter";
      g.fillStyle = pal[0]; g.fillRect(0, 0, S, S);
      const rnd = rng(11);
      for (let i = 0; i < 130; i++) { const x = rnd() * S, y = rnd() * S, r = 60 + rnd() * 200, q = g.createRadialGradient(x, y, 0, x, y, r); const col = pal[1 + (i % 2)]; q.addColorStop(0, col + "8C"); q.addColorStop(1, col + "00"); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
      // 풀결: 짧은 풀잎을 촘촘히
      g.lineCap = "round";
      for (let i = 0; i < 16000; i++) { const x = rnd() * S, y = rnd() * S, l = 5 + rnd() * 9, a = -1.57 + (rnd() - .5) * 1.1; g.strokeStyle = (i % 5 < 2 ? pal[1] : pal[2]) + (i % 5 < 2 ? "70" : "66"); g.lineWidth = 1.4 + rnd() * 1.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 + 2, y + Math.sin(a) * l * .5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
      if (!winter) {
        for (let i = 0; i < 420; i++) { const x = rnd() * S, y = rnd() * S, r = 3.2 + rnd() * 2; g.fillStyle = pal[2] + "AA"; for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x + Math.cos(j * 2.1) * r, y + Math.sin(j * 2.1) * r, r, 0, 7); g.fill(); } }
        const dots = season === "autumn" ? ["#F3D98A", "#E9A15B"] : ["#FFFFFF", "#FFF1A8", "#F9C8D8"];
        for (let i = 0; i < 700; i++) { g.fillStyle = dots[i % dots.length] + "D0"; g.beginPath(); g.arc(rnd() * S, rnd() * S, 1.6 + rnd() * 1.6, 0, 7); g.fill(); }
      }
      // 길: 굽은 선을 따라 둥근 붓을 찍어 가장자리가 들쭉날쭉하게
      const curve = (pts) => { const out = []; let p = pts[0]; const seg = (a, c1, b) => { const n = Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .08)); for (let i = 0; i < n; i++) { const t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * c1[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c1[1] + t * t * b[1]]); } };
        for (let i = 1; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; seg(p, a, m); p = m; } const e = pts[pts.length - 1]; seg(p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2], e); out.push(e); return out; };
      const sand = winter ? ["#D2CDC4", "#E2DED6", "#EEEAE3"] : ["#C9AD7C", "#DDC596", "#EAD7AE"];
      const ways = [[[-6.3, -3.1], [-6, -2.6], [-4, -2.9], [-1, -3.2], [2, -3.2], [5, -3.4], [5.1, -4.4]], [[-3.9, -2.8], [-3.7, 0], [-3.7, 3.2], [-2, 4.2], [2, 4.2], [4.6, 4.6], [5.6, 7], [5.4, 9.4]]].map(curve);
      const dab = (w, col, jit) => { g.fillStyle = col; g.beginPath(); ways.forEach((l) => l.forEach(([x, z]) => { const px = X(x + (rnd() - .5) * jit), py = X(z + (rnd() - .5) * jit), rr = w * k * (.86 + rnd() * .28); g.moveTo(px + rr, py); g.arc(px, py, rr, 0, 7); })); g.fill(); };
      const pond = (sc, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i <= 40; i++) { const b = blob(i / 40 * Math.PI * 2, sc); g.lineTo(X(b[0]), X(b[1])); } g.fill(); };
      g.filter = "blur(5px)"; dab(.58, pal[2] + "B0", .1); pond(1.2, pal[2] + "B0");
      g.filter = "blur(2px)"; dab(.47, sand[0], .12); pond(1.13, sand[0]);
      g.filter = "blur(4px)"; dab(.33, sand[1], .1); dab(.18, sand[2] + "B0", .16);
      g.fillStyle = winter ? "#E6E2DA" : "#CDBE7E"; g.globalAlpha = .6; g.filter = "blur(8px)"; g.beginPath(); g.roundRect(X(2.15), X(-7.95), 5.7 * k, 3.7 * k, 60); g.fill(); g.globalAlpha = 1; // 우리 안
      g.filter = "none";
      // 자갈: 아래는 어둡게 위는 밝게 두 번 찍어 도톰하게
      ways.forEach((l) => { for (let i = 0; i < l.length * 1.6; i++) { const [x, z] = l[Math.floor(rnd() * l.length)], px = X(x + (rnd() - .5) * .9), py = X(z + (rnd() - .5) * .9), r = 2 + rnd() * 4.5, a = rnd() * 3; g.fillStyle = "#8F7A5A66"; g.beginPath(); g.ellipse(px + 1, py + 1.5, r, r * .72, a, 0, 7); g.fill(); g.fillStyle = (i % 3 ? "#F3E6C6" : "#D8D2C4") + "E6"; g.beginPath(); g.ellipse(px, py, r, r * .72, a, 0, 7); g.fill(); } });
      // 길가로 넘어온 풀
      ways.forEach((l) => l.forEach(([x, z], i) => { if (i % 3) return; for (const sgn of [-1, 1]) { const px = X(x + sgn * (.5 + rnd() * .1) * (i % 2 ? 1 : 0) + (rnd() - .5) * 1.1), py = X(z + (rnd() - .5) * 1.1); g.strokeStyle = pal[2] + "CC"; g.lineWidth = 2; for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(px, py); g.lineTo(px + j * 4, py - 9 - rnd() * 5); g.stroke(); } } }));
      // 건물 · 밭 아래 그늘(곱하기)
      g.globalCompositeOperation = "multiply";
      const shade = (x, z, w, d, a) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(96,104,128,${a})`); q.addColorStop(.62, `rgba(96,104,128,${a * .8})`); q.addColorStop(1, "rgba(96,104,128,0)"); g.save(); g.translate(X(x), X(z)); g.scale(w * k, d * k); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
      shade(AT.house[0], AT.house[1], 3.1, 2.5, .5); shade(AT.coop[0], AT.coop[1], 1.7, 1.5, .45); shade(AT.kitchen[0], AT.kitchen[1], 1.9, 1.6, .4); shade(AT.florist[0], AT.florist[1], 1.9, 1.6, .4); shade(AT.knithut[0], AT.knithut[1], 1.9, 1.6, .4); shade(AT.bistro[0], AT.bistro[1], 2.2, 1.9, .4); shade(AT.board[0], AT.board[1], 1, .5, .35);
      g.globalCompositeOperation = "source-over";
      return c;
    }
    island();

    /* ---------- 늘 있는 것 ---------- */
    const fixed = []; // 누를 수 있는 건물
    const fix = (k, name, x, z, r, s) => { const m = put(mesh(k), x, z, r, s); m.userData.tap = { type: name }; fixed.push(m); return m; };
    fix("house", "house", AT.house[0], AT.house[1], 0, 1.12); fix("coop", "coop", AT.coop[0], AT.coop[1], 0, 1);
    fix("board", "board", AT.board[0], AT.board[1], .12, 1.05); fix("mailbox", "mail", AT.mail[0], AT.mail[1], .35, 1.1);
    for (let x = 2.5; x < 8.2; x += 1) { put(mesh("fence"), x, -8.15, 0); if (Math.abs(x - 5.5) > .6) put(mesh("fence"), x, -4.05, 0); }
    for (let z = -7.6; z < -4; z += 1) { put(mesh("fence"), 2, z, Math.PI / 2); put(mesh("fence"), 8, z, Math.PI / 2); }
    [[-8.5, -8.5, 1.35], [-7.2, -8.8, 1.05], [-8.8, -6.9, 1.1], [-2.6, -8.7, 1.15], [1.35, -8.8, 1.05], [8.7, -8.7, 1.2], [-8.9, -2.9, 1.05], [-8.9, .9, .85], [8.8, -3.4, .9]].forEach(([x, z, s], i) => put(mesh("pine"), x, z, i, s));
    // 풀 · 들꽃(한 번에 그림)
    (function scatter() {
      const rnd = rng(23), spots = [], m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
      while (spots.length < 560) {
        const x = (rnd() - .5) * 18, z = (rnd() - .5) * 18;
        if (E.RESERVED.some((r) => x > r[0] - .5 && x < r[2] + .6 && z > r[1] - .4 && z < r[3] + .6) || (Math.abs(x) > 7.6 && Math.abs(z) > 7.6)) continue;
        spots.push([x, z]);
      }
      const lay = (k, l) => { if (!l.length) return; const im = new T.InstancedMesh(G[k], mat, l.length); l.forEach(([x, z], i) => { const s = .75 + rnd() * .6; m4.compose(new T.Vector3(x, 0, z), q.setFromAxisAngle(up, rnd() * 6.3), new T.Vector3(s, s, s)); im.setMatrixAt(i, m4); }); im.receiveShadow = true; scene.add(im); };
      const w = season === "winter"; lay("grass", spots.slice(0, w ? 110 : 440)); lay("daisy", w ? [] : spots.slice(440, 530)); lay("rock", spots.slice(548, 560));
    })();
    // 구름
    const clouds = [];
    (function () {
      const g = new T.SphereGeometry(1, 14, 10), cm = new T.MeshLambertMaterial({ color: "#fff", emissive: "#fff", emissiveIntensity: .25, transparent: true, opacity: .93 }), rnd = rng(3);
      for (let i = 0; i < 9; i++) {
        const c = new T.Group(), n = 4 + (i % 3); for (let j = 0; j < n; j++) { const b = new T.Mesh(g, cm); const s = .7 + rnd() * .7; b.scale.set(s * 1.25, s * .72, s); b.position.set((j - n / 2) * .95, s * .2, rnd() * .7); c.add(b); }
        const a = i / 9 * 6.28; c.position.set(Math.cos(a) * (14 + rnd() * 5), -3.4 - rnd() * 3.5, Math.sin(a) * (14 + rnd() * 5)); c.rotation.y = -Math.PI / 4; c.userData.a = a; scene.add(c); clouds.push(c);
      }
    })();
    // 굴뚝 연기
    const puffs = Array.from({ length: 5 }, (_, i) => { const p = new T.Mesh(new T.SphereGeometry(.16, 10, 8), new T.MeshLambertMaterial({ color: "#fff", emissive: "#fff", emissiveIntensity: .3, transparent: true, depthWrite: false })); p.userData.t = i / 5; scene.add(p); return p; });
    // 계절 알갱이: 눈 · 꽃잎 · 낙엽 · 반딧불
    const bits = (function () {
      const n = { winter: 130, spring: 34, autumn: 30, summer: 26 }[season], g = new T.BufferGeometry(), p = new Float32Array(n * 3), rnd = rng(7);
      for (let i = 0; i < n; i++) p.set([(rnd() - .5) * 20, rnd() * 8, (rnd() - .5) * 20], i * 3);
      g.setAttribute("position", new T.BufferAttribute(p, 3));
      const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d");
      if (season === "spring" || season === "autumn") { x.fillStyle = "#fff"; x.beginPath(); x.ellipse(16, 16, 13, 7, .6, 0, 7); x.fill(); } else { const q = x.createRadialGradient(16, 16, 0, 16, 16, 15); q.addColorStop(0, "#fff"); q.addColorStop(.5, "#ffffffcc"); q.addColorStop(1, "#ffffff00"); x.fillStyle = q; x.fillRect(0, 0, 32, 32); }
      const m = new T.PointsMaterial({ map: new T.CanvasTexture(c), size: { winter: .26, spring: .26, autumn: .3, summer: .26 }[season], color: { winter: "#fff", spring: "#FFC4D0", autumn: "#E8973F", summer: "#FFF3A0" }[season], transparent: true, depthWrite: false });
      const pts = new T.Points(g, m); pts.frustumCulled = false; scene.add(pts); return { pts, p, n, g, m };
    })();

    /* ---------- 말풍선 그림(아이콘) ---------- */
    const texs = {};
    const icon = (k) => { const i = new Image(); i.src = `assets/farm/icons/${k}.webp${V}`; return i; };
    function sprite(k, bubble) {
      const key = k + (bubble ? "*" : "");
      if (!texs[key]) {
        const c = document.createElement("canvas"); c.width = c.height = 128; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; const img = MARK[k] ? {} : icon(k);
        img.onload = () => { const g = c.getContext("2d"); if (MARK[k]) { if (bubble) { g.fillStyle = "#fff"; g.beginPath(); g.arc(64, 58, 52, 0, 7); g.fill(); g.beginPath(); g.moveTo(50, 104); g.lineTo(64, 125); g.lineTo(78, 104); g.fill(); g.setTransform(.7, 0, 0, .7, 19, 14); } MARK[k](g); g.setTransform(1, 0, 0, 1, 0, 0); } else if (bubble) { g.fillStyle = "#fff"; g.beginPath(); g.arc(64, 58, 52, 0, 7); g.fill(); g.beginPath(); g.moveTo(50, 104); g.lineTo(64, 125); g.lineTo(78, 104); g.fill(); g.drawImage(img, 26, 20, 76, 76); } else g.drawImage(img, 4, 4, 120, 120); t.needsUpdate = true; };
        if (MARK[k]) img.onload();
        texs[key] = t;
      }
      const s = new T.Sprite(new T.SpriteMaterial({ map: texs[key], transparent: true, depthTest: false })); s.renderOrder = 10; return s;
    }

    // 코드로 그리는 작은 기호: 반짝 · 음표 · 꽃잎 · Zzz · 팝콘 · 느낌표 · 물결 · 잎
    const MARK = {
      spark(g) { g.fillStyle = "#FFF1A6"; g.strokeStyle = "#F2B632"; g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 15 : 52; g.lineTo(64 + Math.sin(a) * r, 64 - Math.cos(a) * r); } g.closePath(); g.lineJoin = "round"; g.stroke(); g.fill(); },
      note(g) { g.fillStyle = "#4D73A8"; g.beginPath(); g.ellipse(42, 96, 18, 14, -.4, 0, 7); g.fill(); g.fillRect(53, 24, 9, 72); g.beginPath(); g.moveTo(53, 24); g.quadraticCurveTo(92, 34, 90, 70); g.quadraticCurveTo(80, 50, 58, 50); g.fill(); },
      petal(g) { g.fillStyle = "#FFB9C6"; g.beginPath(); g.moveTo(64, 14); g.quadraticCurveTo(116, 58, 64, 114); g.quadraticCurveTo(12, 58, 64, 14); g.fill(); },
      gold(g) { g.fillStyle = "#FFC93C"; g.beginPath(); g.moveTo(64, 14); g.quadraticCurveTo(106, 58, 64, 114); g.quadraticCurveTo(22, 58, 64, 14); g.fill(); },
      puff(g) { const q = g.createRadialGradient(64, 64, 0, 64, 64, 58); q.addColorStop(0, "#C9B2F2"); q.addColorStop(1, "#C9B2F200"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); },
      glow(g) { const q = g.createRadialGradient(64, 64, 0, 64, 64, 58); q.addColorStop(0, "#FFFCE0"); q.addColorStop(.25, "#FFE680"); q.addColorStop(1, "#FFE68000"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); },
      zzz(g) { g.fillStyle = "#fff"; g.strokeStyle = "#5E7BA8"; g.lineJoin = "round"; [[20, 112, 46], [58, 76, 36], [88, 46, 27]].forEach(([x, y, z]) => { g.lineWidth = z / 3.2; g.beginPath(); g.moveTo(x, y - z * .7); g.lineTo(x + z * .7, y - z * .7); g.lineTo(x, y); g.lineTo(x + z * .7, y); g.stroke(); }); },
      popcorn(g) { [["#FFE9B0", 4], ["#FFFDF4", 0]].forEach(([c, d]) => { g.fillStyle = c; [[44, 50, 26], [80, 46, 24], [90, 78, 23], [56, 86, 27], [66, 64, 28]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x + d, y + d * 1.5, r, 0, 7); g.fill(); }); }); g.fillStyle = "#F6C04A"; g.beginPath(); g.arc(66, 68, 9, 0, 7); g.fill(); },
      call(g) { g.fillStyle = "#E98B2E"; g.beginPath(); g.roundRect(54, 20, 20, 58, 10); g.fill(); g.beginPath(); g.arc(64, 96, 11, 0, 7); g.fill(); },
      wave(g) { g.strokeStyle = "#EAF7FF"; g.lineWidth = 9; g.beginPath(); g.ellipse(64, 64, 50, 26, 0, 0, 7); g.stroke(); },
      leaf(g) { g.fillStyle = "#8CC665"; g.beginPath(); g.moveTo(18, 104); g.quadraticCurveTo(16, 24, 110, 20); g.quadraticCurveTo(106, 108, 18, 104); g.fill(); },
      steam(g) { const q = g.createRadialGradient(64, 64, 0, 64, 64, 56); q.addColorStop(0, "#FFFFFFdd"); q.addColorStop(1, "#FFFFFF00"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); },
      dust(g) { const q = g.createRadialGradient(64, 64, 0, 64, 64, 56); q.addColorStop(0, "#C79F78"); q.addColorStop(1, "#C79F7800"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); },
    };
    /* ---------- 밭 ---------- */
    const plots = [];
    let sign = null, S = null;
    const stageOf = (p, now) => { const g = E.progress(p, now); return g >= 1 ? 2 : g > .3 || p.re ? 1 : 0; };
    function drawPlot(i, p, now) {
      let q = plots[i];
      if (!q) { const [x, z] = plotAt(i); q = plots[i] = { x, z, soil: put(mesh("soil", dirt, false), x, z, 0), crop: null, key: "", hint: null, pop: 0 }; q.soil.scale.setScalar(.001); q.grow = 0; }
      q.soil.material = p && p.w.length ? wet : dirt;
      const st = p ? stageOf(p, now) : -1, key = p ? p.c + st + p.at : "";
      if (key !== q.key) {
        if (q.crop) scene.remove(q.crop);
        q.crop = null; q.key = key;
        if (p) { q.crop = put(mesh(st === 0 ? "sprout" : `${p.c}_${st}`, warm), q.x, q.z, FACE + (i * 1.7) % .3 - .15); q.crop.position.y = .1; q.pop = reduce ? 1 : 0; if (st === 2 && S0) { q.joy = 1; burst(E.isBig(p) ? "spark" : "leaf", q.x, .5, q.z, E.isBig(p) ? 10 : 5, .24); } }
        renderer.shadowMap.needsUpdate = true;
      }
      if (q.crop) { const g = E.progress(p, now); q.size = st === 0 ? 1.15 + g * .8 : st === 1 ? .8 + (g - .3) * .5 : E.isBig(p) ? 1.5 : 1; q.c = p.c; }
      q.st = st;
      q.ready = st === 2;
      const need = p && st < 2 && !p.w.includes(o.me);
      if (need && !q.hint) { q.hint = sprite("drop", true); q.hint.scale.setScalar(.5); scene.add(q.hint); }
      if (!need && q.hint) { scene.remove(q.hint); q.hint = null; }
      if (q.hint) q.hint.position.set(q.x, .8 + (st ? .12 : 0), q.z);
    }

    /* ---------- 동물 · 사람 ---------- */
    const actors = {};
    const shadowTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), q = g.createRadialGradient(32, 32, 4, 32, 32, 31); q.addColorStop(0, "rgba(40,45,80,.42)"); q.addColorStop(1, "rgba(40,45,80,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
    const shadowG = new T.PlaneGeometry(1, 1); shadowG.rotateX(-Math.PI / 2);
    function actor(id, kind, x, z, size) {
      const g = new T.Group(), body = mesh(kind === "bee" ? "beehive" : kind, warm, false), sh = new T.Mesh(shadowG, new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
      sh.scale.setScalar(size); sh.position.y = .015; g.add(body, sh); g.position.set(x, 0, z); scene.add(g);
      const a = { id, kind, g, body, x, z, tx: x, tz: z, dir: .7, hop: Math.random() * 6, wait: Math.random() * 4, sp: { hen: .8, sheep: .55, cow: .45, cat: 1, puppy: 1.5, bee: 0 }[kind] || 2.6, bub: null, size, joy: 0 };
      return (actors[id] = a);
    }
    const CATS = [[-2.3, -2.7], [-3.6, .6], [1.2, -3.2], [-3.7, 3.9], [3.4, 4.4]];
    function stroll(a) {
      if (a.kind === "bee" || a.id === "v") { a.wait = 99; return; }
      if (a.kind === "puppy") { const p = actors["p" + (Math.random() < .5 ? me : you)]; a.tx = Math.max(-4.4, Math.min(4.6, p.x + (Math.random() - .5) * 2.2)); a.tz = Math.max(-3.2, Math.min(4.6, p.z + 1 + Math.random())); a.wait = 5 + Math.random() * 9; return; }
      if (a.kind === "cat") { const p = CATS[Math.floor(Math.random() * CATS.length)]; a.tx = p[0]; a.tz = p[1]; a.wait = 14 + Math.random() * 22; return; }
      for (let i = 0; i < 8; i++) { const x = PEN[0] + .5 + Math.random() * (PEN[2] - PEN[0] - 1), z = PEN[1] + .5 + Math.random() * (PEN[3] - PEN[1] - .9); if (x > 5.1 && z < -5.7) continue; if (Object.values(actors).some((b) => b !== a && Math.hypot(b.tx - x, b.tz - z) < .95)) continue; a.tx = x; a.tz = z; break; }
      a.wait = 3 + Math.random() * 8;
    }
    const me = o.me, you = 1 - me, PK = ["junho", "joan"];
    actor("p" + me, PK[me], -3.6, -1.2, .75); actor("p" + you, PK[you], AT.porch[0][0], AT.porch[0][1], .75);
    const cans = {}; [0, 1].forEach((w) => { const c = mesh("can", warm, false); c.position.set(.3, .42, .2); c.visible = false; actors["p" + w].body.add(c); cans[w] = c; });
    actors["p" + you].home = true;
    function goTo(who, x, z, tool) {
      const a = actors["p" + who]; if (!a) return;
      const d = Math.hypot(x - a.x, z - a.z) || 1, back = Math.min(.8, d); // 한 발 앞에 섬
      a.tx = x - (x - a.x) / d * back; a.tz = z - (z - a.z) / d * back; a.face = [x, z]; a.home = false; a.idle = 0;
      cans[who].visible = tool === "water"; a.toolT = 2.2;
    }

    /* ---------- 장식 ---------- */
    const deco = {};
    let edit = false, ghost = null;
    function drawDeco(list) {
      const seen = {};
      list.forEach((d) => {
        seen[d.id] = 1; let m = deco[d.id];
        if (!m) { m = deco[d.id] = put(mesh(d.kind), d.x, d.z); m.userData.tap = { type: "deco", id: d.id }; if (d.tree) { m.userData.tree = d.id; m.userData.fr = FRUIT_AT.map((p) => { const f = mesh("fr_" + d.tree, mat, false); f.position.set(p[0], p[1], p[2]); f.rotation.y = FACE; f.visible = false; m.add(f); return f; }); } if (d.kind === "windmill") { const b = mesh("blades", mat, false); b.position.set(0, 1.5, .46); m.add(b); m.userData.b = b; } m.userData.pop = S0 && !reduce ? 0 : 1; }
        m.position.set(d.x, 0, d.z); m.rotation.y = d.tree ? FACE : d.r * Math.PI / 2; m.visible = !(ghost && ghost.id === d.id);
      });
      Object.keys(deco).forEach((id) => { if (!seen[id]) { scene.remove(deco[id]); delete deco[id]; } });
      renderer.shadowMap.needsUpdate = true;
    }
    const tile = new T.Mesh(new T.PlaneGeometry(.98, .98), new T.MeshBasicMaterial({ color: "#7FD08A", transparent: true, opacity: .55, depthWrite: false })); tile.rotation.x = -Math.PI / 2; tile.position.y = .02; tile.visible = false; scene.add(tile);
    function setPlace(g) { // { kind, x, z, r, id? } | null
      if (ghost && ghost.m) scene.remove(ghost.m);
      ghost = g; tile.visible = !!g;
      if (g) { g.m = mesh(g.kind, mat, false); scene.add(g.m); if (g.x == null) { const c = [Math.round(look.x), Math.round(look.z)]; const free = nearest(c[0], c[1], g.id); g.x = free[0]; g.z = free[1]; } moveGhost(g.x, g.z); }
      if (S) drawDeco(S.deco.concat(treesOf(S)));
    }
    function nearest(x, z, id) { let best = [x, z], bd = 1e9; for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const d = Math.hypot(i - x, j - z); if (d < bd && E.canPlace(S, i, j, id)) { bd = d; best = [i, j]; } } return best; }
    function moveGhost(x, z) { if (!ghost) return; x = Math.max(-8, Math.min(8, Math.round(x))); z = Math.max(-8, Math.min(8, Math.round(z))); ghost.x = x; ghost.z = z; ghost.ok = E.canPlace(S, x, z, ghost.id); ghost.m.position.set(x, 0, z); ghost.m.rotation.y = (ghost.r || 0) * Math.PI / 2; tile.position.set(x, .02, z); tile.material.color.set(ghost.ok ? "#7FD08A" : "#E88A80"); o.onGhost && o.onGhost(ghost); }

    /* ---------- 음식점 안 ---------- */
    let room = null;
    const rooms = {};
    function enter(on) {   // on: false | true("cafe") | "home"
      const k = on === true ? "cafe" : on;
      if (k && !rooms[k]) { rooms[k] = (k === "home" ? JJ.farmHome : JJ.farmCafe).create({ T, cam, mesh, mat, warm, sprite, me: o.me, reduce, clock, shadow: shadowTex, canvas, onGhost: o.onGhost }); rooms[k].kind = k; rooms[k].scene.environment = scene.environment; rooms[k].size(W, H); }
      if (k && room && room.on && room !== rooms[k]) room.on = false;
      if (k) room = rooms[k];
      if (!room || !!room.on === !!on) return; room.on = !!on; fingers.clear(); mode = "";
      uni.uSnow.value = !on && season === "winter" ? 1 : 0; uni.uGlow.value = on ? .75 : night; uni.uLeaf.value.copy(on ? new T.Vector3(1, 1, 1) : leafC);
      if (on) { canvas.style.background = "linear-gradient(180deg, #F9E6CC 0%, #F3D3B4 100%)"; o.onSky && o.onSky("#F9E6CC"); room.dirty(); if (S) room.sync(S, actors["p" + you].on); } else { sky = ""; light(); }
      renderer.shadowMap.needsUpdate = true;
    }

    /* ---------- 상태 맞추기 ---------- */
    let S0 = null, guest = -1;
    // 공방: 열리기 전에는 아무것도 없음 → 지을 수 있으면 표지판 → 지으면 건물(다 된 것이 있으면 말풍선)
    const shops = {};
    function drawShop(k, shop, open, now) {
      const want = shop ? k : open ? "plot_sign" : "", at = AT[k];
      let q = shops[k] || (shops[k] = { m: null, k: "", bub: null, pop: 1 });
      if (q.k !== want) {
        if (q.m) { scene.remove(q.m); fixed.splice(fixed.indexOf(q.m), 1); }
        q.k = want; q.m = null; q.pop = S0 && !reduce ? 0 : 1;
        if (want) { q.m = fix(want, "shop", at[0], at[1], k === "knithut" ? .35 : 0, 1); q.m.userData.tap.b = k; if (S0) burst("spark", at[0], 1.2, at[1], 14, .3); }
        renderer.shadowMap.needsUpdate = true;
      }
      const done = shop && shop.q.find((x) => x.end <= now), r = done ? done.r : k === "bistro" && S.cafe && S.cafe.run ? "call" : "";
      if ((q.r || "") !== r) { if (q.bub) scene.remove(q.bub); q.bub = null; q.r = r; if (r) { q.bub = sprite(r, true); q.bub.scale.setScalar(.95); scene.add(q.bub); } }
      if (q.bub) q.bub.position.set(at[0], 3.1, at[1]);
      q.busy = !!(shop && shop.q.some((x) => x.end > now));
    }
    const treesOf = (s) => (s.trees || []).map((t) => ({ id: t.id, kind: "tree_" + t.kind, tree: t.kind, x: t.x, z: t.z, r: 0 }));
    const sig = (s) => JSON.stringify([s.deco, (s.trees || []).map((t) => [t.id, t.x, t.z])]);
    /* ---------- 과일 · 주울 것 · 선물 상자 · 풍선 · 날씨 ---------- */
    const finds = {}; let gift = null, bal = null, wx = "", rain = null, bow = null;
    function drawExtra(state, now) {
      (state.trees || []).forEach((t) => { const m = deco[t.id]; if (!m) return; const ripe = now >= E.treeAt(t); if (m.userData.ripe !== ripe) { m.userData.ripe = ripe; m.userData.fr.forEach((f) => { f.visible = ripe; }); if (m.userData.bub) { m.remove(m.userData.bub); m.userData.bub = null; } if (ripe) { const b = m.userData.bub = sprite(E.TREES[t.kind].fruit, true); b.scale.setScalar(.8); b.position.y = 2.9; m.add(b); } renderer.shadowMap.needsUpdate = true; } });
      const seen = {}, d = state.find ? state.find.d : "";
      (state.find ? state.find.list : []).forEach((f) => { const id = d + f.id; seen[id] = 1; if (!finds[id]) { const m = finds[id] = put(mesh(FIND[f.k], mat, false), f.x + .18, f.z + .2, FACE, 1.25); m.userData.f = f.id; m.userData.pop = S0 && !reduce ? 0 : 1; const sp = sprite("spark"); sp.scale.setScalar(.2); sp.position.set(.16, .5, .1); m.add(sp); m.userData.sp = sp; } });
      Object.keys(finds).forEach((id) => { if (!seen[id]) { scene.remove(finds[id]); finds[id].userData.sp.material.dispose(); delete finds[id]; } });
      if (!gift) { gift = put(mesh("giftbox"), BOX[0], BOX[1], FACE, 1.15); gift.userData.tap = { type: "box" }; fixed.push(gift); }
      const g = E.boxReady(state, me, now); if (gift.visible !== g) { gift.visible = g; renderer.shadowMap.needsUpdate = true; }
      const up = now >= state.bal;
      if (up && !bal) { bal = mesh("gballoon", mat, false); bal.userData.t = 0; scene.add(bal); } else if (!up && bal) { scene.remove(bal); bal = null; }
      const w = o.weather || E.weather(state, now);
      if (w !== wx) {
        wx = w; light();
        if (rain) { scene.remove(rain); rain.geometry.dispose(); rain.material.dispose(); rain = null; }
        if (w === "rain" && !reduce) { const n = 420, p = new Float32Array(n * 6), rnd = rng(11); for (let i = 0; i < n; i++) { const x = (rnd() - .5) * 24, y = rnd() * 9, z = (rnd() - .5) * 24; p.set([x, y, z, x - .05, y - .42, z], i * 6); } const gm = new T.BufferGeometry(); gm.setAttribute("position", new T.BufferAttribute(p, 3)); rain = new T.LineSegments(gm, new T.LineBasicMaterial({ color: "#DCEBFA", transparent: true, opacity: .7, depthWrite: false })); rain.frustumCulled = false; scene.add(rain); }
      }
      const rb = o.weather ? o.weather === "rainbow" : E.rainbow(state, now);
      if (rb && !bow) {   // 비 갠 뒤 무지개: 농장 뒤쪽 하늘에 일곱 빛 띠
        bow = new T.Group(); ["#F27C8A", "#F6A55C", "#FFD978", "#8FCB8A", "#7FB5E6", "#8F9BE0", "#B79AE0"].forEach((c, i) => { const a = new T.Mesh(new T.TorusGeometry(6.4 - i * .24, .12, 6, 64, Math.PI), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .42, depthWrite: false, fog: false })); bow.add(a); });
        bow.position.set(-5.5, -1.6, -5.5); bow.rotation.y = FACE; bow.renderOrder = -1; scene.add(bow);
      } else if (!rb && bow) { scene.remove(bow); bow.children.forEach((a) => { a.geometry.dispose(); a.material.dispose(); }); bow = null; }
    }
    function sync(state, online) {
      S = state; const now = clock();
      state.plots.forEach((p, i) => drawPlot(i, p, now));
      const f = E.expand(state);
      if (!sign) { sign = put(mesh("plot_sign"), 0, 0, .35); sign.userData.tap = { type: "expand" }; fixed.push(sign); }
      sign.visible = !!f; if (f) { const c = plotAt(state.plots.length + (state.plots.length === 18 ? 2 : 1)); sign.position.set(c[0], 0, c[1]); }
      state.animals.forEach((a) => {
        const hv = a.kind === "bee" && HIVES[state.animals.filter((x) => x.kind === "bee").indexOf(a) % 2];
        const v = actors[a.id] || actor(a.id, a.kind, hv ? hv[0] : a.kind === "cat" ? CATS[0][0] : a.kind === "puppy" ? -3.2 : 3.4 + Math.random() * 2, hv ? hv[1] : a.kind === "cat" ? CATS[0][1] : a.kind === "puppy" ? 3.4 : -5 - Math.random(), { hen: .6, sheep: 1.05, cow: 1.25, cat: .55, puppy: .55, bee: .7 }[a.kind]);
        const ready = now >= E.giftAt(a), it = E.ANIMALS[a.kind].item;
        if (ready && !v.bub) { v.bub = sprite(it, true); v.bub.scale.setScalar(.72); v.g.add(v.bub); }
        if (!ready && v.bub) { v.g.remove(v.bub); v.bub = null; }
      });
      Object.keys(E.SHOPS).forEach((k) => drawShop(k, state.shops[k], E.level(state) >= E.SHOPS[k].lv, now));
      const w = E.visitor(state, now);
      if (guest !== w) {
        if (actors.v) { scene.remove(actors.v.g); delete actors.v; }
        guest = w;
        if (w >= 0) { const v = actor("v", E.NEIGHBORS[w].id, AT.visitor[0], AT.visitor[1], .75); v.bub = sprite("call", true); v.bub.scale.setScalar(.62); v.g.add(v.bub); v.dir = FACE; }
      }
      if (!S0 || sig(S0) !== sig(state)) drawDeco(state.deco.concat(treesOf(state)));
      drawExtra(state, now);
      const y = actors["p" + you];
      if (online !== undefined && y.on !== online) { y.on = online; if (online && y.home) { y.tx = -3.4; y.tz = -2.4; y.home = false; } }
      if (!y.on && !y.home && !(y.toolT > 0)) { y.home = true; y.tx = AT.porch[0][0]; y.tz = AT.porch[0][1]; }
      if (room && room.on) room.sync(state, online === undefined ? y.on : online);
      S0 = state;
    }
    const slow = setInterval(() => { if (S && !document.hidden) sync(S); }, 1000);
    const sunT = setInterval(light, 60000);

    /* ---------- 반짝임 ---------- */
    const flies = [];
    // where: { plot } | { animal } | { x, z } — k: 아이콘 이름
    function spot(w) { if (w.plot != null) { const p = plotAt(w.plot); return [p[0], .6, p[1]]; } if (w.animal && actors[w.animal]) { const a = actors[w.animal]; a.joy = 1; return [a.x, 1, a.z]; } return [w.x || 0, 1, w.z || 0]; }
    function fx(k, w, n) {
      const p = spot(w);
      for (let i = 0; i < (n || 1); i++) { const s = sprite(k); const drop = k === "drop"; s.scale.setScalar(drop ? .2 : .55); s.position.set(p[0] + (i - ((n || 1) - 1) / 2) * (drop ? .2 : .42), p[1] + (drop ? .8 : .3), p[2] + (drop ? (Math.random() - .5) * .6 : 0)); s.userData = { t: -i * (drop ? .05 : .09), drop, y: s.position.y }; s.visible = false; scene.add(s); flies.push(s); }
      if (w.plot != null && plots[w.plot]) plots[w.plot].nod = 1;
    }
    // 터지는 알갱이: 위로 흩어졌다 떨어짐
    const bitsFly = [];
    function burst(k, x, y, z, n, size, up) {
      if (reduce) return;
      for (let i = 0; i < n; i++) { const m = sprite(k), a = Math.random() * 6.28, r = .5 + Math.random() * .9; m.scale.setScalar(size * (.7 + Math.random() * .6)); m.position.set(x, y, z); m.userData = { v: [Math.cos(a) * r, (up == null ? 2.2 : up) + Math.random() * 1.4, Math.sin(a) * r], t: 0, g: up == null ? 5.2 : .3, life: up == null ? 1 : 2, s: m.scale.x }; if (k !== "wave" && k !== "heart") m.material.rotation = Math.random() * 6; scene.add(m); bitsFly.push(m); }
    }
    // 가만히 있을 때 작물마다 내는 작은 기운(종류마다 다름)
    const AURA = { wheat: "note", tulip: "petal", lavender: "puff", sunflower: "glow", mushroom: "glow", star: "spark", heartberry: "heart", potato: "zzz", cabbage: "zzz", carrot: "note", pea: "note", eggplant: "spark" };
    function aura(q) {
      const k = q.st === 2 ? AURA[q.c] : q.st >= 0 ? "zzz" : ""; if (!k || reduce) return;
      const m = sprite(k); m.scale.setScalar(k === "zzz" ? .42 : k === "puff" ? .8 : .3); m.position.set(q.x + (Math.random() - .5) * .5, .65, q.z + (Math.random() - .5) * .5); m.userData = { v: [.12, .42, -.1], t: 0, g: 0, life: 2.2, s: m.scale.x, soft: 1 }; if (k !== "zzz" && k !== "heart" && k !== "note") m.material.rotation = Math.random() * 3; scene.add(m); bitsFly.push(m);
    }
    // 거둘 때 작물마다 다른 터짐
    const POP = { carrot: "dust", radish: "dust", potato: "dust", wheat: "gold", corn: "popcorn", sunflower: "gold", tulip: "petal", lavender: "puff", mushroom: "glow", star: "spark", heartberry: "heart" };
    function reap(i, c, y) {
      const p = plotAt(i), k = POP[c] || "leaf";
      burst(k, p[0], .5, p[1], y.big ? 16 : 8, k === "puff" || k === "glow" ? .6 : .34);
      if (y.coins) burst("popcorn", p[0], .8, p[1], 14, .4);
      if (y.big) burst("spark", p[0], .8, p[1], 14, .4);
      fx(c, { plot: i }, Math.min(5, y.n));
      if (y.gift) setTimeout(() => !dead && fx(y.gift, { plot: i }, 1), 350);
      if (y.hearts > 1) fx("heart", { x: p[0], z: p[1] - .4 }, Math.min(3, y.hearts));
    }
    // 말풍선 글 — 작물 · 동물 · 이웃이 한마디
    let talk = null;
    function say(w, text) {
      if (talk) { scene.remove(talk); talk.material.map.dispose(); talk.material.dispose(); }
      const c = document.createElement("canvas"), g = c.getContext("2d"), F = "500 34px Paperlogy, sans-serif"; g.font = F;
      const tw = Math.ceil(g.measureText(text).width) + 52; c.width = tw; c.height = 88; g.font = F;
      g.fillStyle = "#fff"; g.beginPath(); g.roundRect(2, 2, tw - 4, 64, 32); g.fill(); g.beginPath(); g.moveTo(tw / 2 - 12, 62); g.lineTo(tw / 2, 84); g.lineTo(tw / 2 + 12, 62); g.fill();
      g.fillStyle = "#1F3A5F"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, tw / 2, 36);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
      talk = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: false })); talk.renderOrder = 20;
      const a = w.animal && actors[w.animal], p = w.plot != null ? plotAt(w.plot) : a ? [a.x, a.z] : [w.x, w.z];
      if (a) a.joy = 1; if (w.plot != null && plots[w.plot]) plots[w.plot].joy = 1;
      talk.userData = { t: 0, w: tw / 88 }; talk.position.set(p[0], w.h || (w.plot != null ? 1.25 : 1.5), p[1]); scene.add(talk);
    }
    // 낚시: 찌가 떠 있다가 물면 쏙 — 화면(farm.js)이 시점을 정함
    let bob = null;
    function fishing(on) { // 1 던짐 · 2 물었음 · 0 거둠
      if (on === 1) { goTo(me, AT.fish[0] - .8, AT.fish[1] + .1); if (!bob) { bob = mesh("bobber", warm, false); bob.scale.setScalar(1.5); scene.add(bob); } bob.position.set(AT.pond[0] + .35, -.05, AT.pond[1] + .1); bob.userData.bite = 0; burst("wave", bob.position.x, 0, bob.position.z, 3, .4, .1); }
      else if (on === 2 && bob) { bob.userData.bite = 1; burst("wave", bob.position.x, 0, bob.position.z, 5, .5, .1); }
      else if (bob) { scene.remove(bob); bob = null; }
    }
    // 누가 무엇을 했는지 — 인형이 걸어가서 함
    function act(who, m, state) {
      if (m.p != null && plots[m.p]) goTo(who, plots[m.p].x, plots[m.p].z, m.k === "water" ? "water" : "");
      else if ((m.k === "pet" || m.k === "gift") && actors[m.id]) goTo(who, actors[m.id].x, actors[m.id].z);
      else if (m.k === "order" || m.k === "skip") goTo(who, AT.board[0] + .4, AT.board[1] + 1);
      else if (m.k === "story") goTo(who, AT.visitor[0] + .3, AT.visitor[1] + 1.2);
      else if (m.k === "make" || m.k === "take" || m.k === "build") { const b = AT[m.b || E.RECIPES[m.r].at]; goTo(who, b[0] + (b[0] > 5 ? -1.6 : b[0] < -5 ? 1.7 : .3), b[1] + (b[0] > 5 || b[0] < -5 ? .7 : 1.9)); }
      else if (m.k === "fish" && who !== me) goTo(who, AT.fish[0] - .6, AT.fish[1] + 1);
      else if (m.k === "five") { [0, 1].forEach((w) => { const a = actors["p" + w]; a.home = false; a.tx = AT.five[0] + (w ? .42 : -.42); a.tz = AT.five[1] + (w ? -.42 : .42); a.face = [AT.five[0], AT.five[1]]; a.idle = -3; a.toolT = 5; a.cheer = 1; }); }
      else if (m.k === "note") goTo(who, AT.mail[0] + .3, AT.mail[1] + .9);
      else if (m.k === "place" || m.k === "move" || (m.k === "tree" && m.x != null)) goTo(who, m.x, m.z + .6);
      else if (m.k === "shake" && deco[m.id]) goTo(who, deco[m.id].position.x + .5, deco[m.id].position.z + .8);
      else if (m.k === "pick" && m.at) goTo(who, m.at[0] + .4, m.at[1] + .5);
      else if (m.k === "box") goTo(who, BOX[0] + .5, BOX[1] + .6);
    }

    /* ---------- 카메라 · 손가락 ---------- */
    const look = new T.Vector3(0, 0, 0), want = new T.Vector3(), view = new T.Vector3(1, .92, 1).normalize();
    let dist = 40, wantD = 40, minD = 20, maxD = 60, W = 1, H = 1;
    function resize() {
      const r = canvas.getBoundingClientRect(); if (!r.width || !r.height) return;
      const first = W === 1; W = r.width; H = r.height;
      Object.values(rooms).forEach((x) => x.size(W, H));
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, (W * H > 900000 ? 1.5 : 2) - tier * .35)); renderer.setSize(W, H, false); if (post) post.size(W, H, renderer.getPixelRatio());
      cam.aspect = W / H; cam.updateProjectionMatrix();
      const tv = Math.tan(T.MathUtils.degToRad(cam.fov / 2)), th = tv * cam.aspect;
      const fit = (w, h) => Math.max(w / 2 / th, h / 2 / tv);
      maxD = fit(25, 21); minD = Math.min(fit(5.5, 5.5), maxD * .6);
      if (first) { // 처음 보이는 범위: 세로 휴대폰은 집 · 밭이 화면 너비 가득, 넓은 화면은 섬 전체
        const tall = H > W * 1.15; wantD = dist = Math.min(maxD, tall ? fit(8.8, 9) : H < 480 ? fit(17, 10.5) : fit(18, 14.5));
        want.set(tall ? -1.5 : -.6, 0, tall ? -1.3 : -.6); look.copy(want);
      }
      wantD = Math.max(minD, Math.min(maxD, wantD));
    }
    const ro = new ResizeObserver(resize); ro.observe(canvas);
    const ray = new T.Raycaster(), ndc = new T.Vector2(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();
    const aim = (x, y) => { const r = canvas.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, -((y - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam); };
    const floor = (x, y, h) => { aim(x, y); ground.constant = -(h || 0); return ray.ray.intersectPlane(ground, hit) ? [hit.x, hit.z] : null; };
    const plotUnder = (x, y) => { const p = floor(x, y, .15); if (!p) return -1; for (let i = 0; i < plots.length; i++) if (Math.abs(p[0] - plots[i].x) < GAP / 2 && Math.abs(p[1] - plots[i].z) < GAP / 2) return i; return -1; };
    function pick(x, y) {
      if (edit) { aim(x, y); const h = ray.intersectObjects(Object.values(deco), true)[0]; if (h) { let m = h.object; while (m && !m.userData.tap) m = m.parent; if (m) return m.userData.tap; } return null; }
      // 동물은 넉넉하게: 화면에서 가까운 것
      let best = null, bd = 34; const v = new T.Vector3(), r = canvas.getBoundingClientRect();
      Object.values(actors).forEach((a) => { for (const h of [.4, a.bub ? 1.35 : .7]) { v.set(a.x, h, a.z).project(cam); const d = Math.hypot((v.x + 1) / 2 * W + r.left - x, (1 - v.y) / 2 * H + r.top - y); if (d < bd) { bd = d; best = a; } } });
      // 풍선 · 주울 것도 넉넉하게
      const near = (px, py, pz) => { v.set(px, py, pz).project(cam); return Math.hypot((v.x + 1) / 2 * W + r.left - x, (1 - v.y) / 2 * H + r.top - y); };
      if (bal && Math.min(near(bal.position.x, bal.position.y + 1.45, bal.position.z), near(bal.position.x, bal.position.y + .3, bal.position.z)) < 40) return { type: "balloon" };
      let fb = null, fd = 30; Object.values(finds).forEach((m) => { const d = near(m.position.x, .15, m.position.z); if (d < fd) { fd = d; fb = m; } });
      if (fb && !(best && bd < fd)) return { type: "find", id: fb.userData.f, x: fb.position.x, z: fb.position.z };
      const pi = plotUnder(x, y);
      if (pi >= 0 && o.canPaint(pi) && !(best && best.bub && bd < 18)) return { type: "plot", i: pi };
      if (best && (pi < 0 || bd < 18)) return best.id === "v" ? { type: "visitor", w: guest } : best.id[0] === "p" ? { type: "person", who: Number(best.id[1]) } : { type: "animal", id: best.id };
      aim(x, y); const h = ray.intersectObjects(fixed.concat(Object.values(deco).filter((m) => m.userData.tree)).filter((m) => m.visible), false)[0];
      if (h) return h.object.userData.tree ? { type: "tree", id: h.object.userData.tree } : h.object.userData.tap;
      if (pi >= 0) return { type: "plot", i: pi };
      const f = floor(x, y); return f && Math.hypot((f[0] - AT.pond[0]) / 1.5, (f[1] - AT.pond[1]) / 1.8) < 1 ? { type: "pond" } : null;
    }
    const fingers = new Map(); let mode = "", moved = 0, last = null, pinch = 0, vel = [0, 0], painted = -1;
    const pan = (ax, ay, bx, by) => { const a = floor(ax, ay), k = a && [a[0], a[1]], b = floor(bx, by); if (!k || !b) return; want.x += k[0] - b[0]; want.z += k[1] - b[1]; clamp(); look.copy(want); };
    const clamp = () => { want.x = Math.max(-7, Math.min(7, want.x)); want.z = Math.max(-7, Math.min(7, want.z)); };
    const down = (e) => {
      if (e.button > 0) return; e.preventDefault();
      try { canvas.setPointerCapture(e.pointerId); } catch (x) {}
      if (room && room.on) { const r = canvas.getBoundingClientRect(); if (room.kind === "home") { wake(); room.down(e.clientX - r.left, e.clientY - r.top); fingers.set(e.pointerId, [e.clientX, e.clientY]); return; } const i = room.pick(e.clientX - r.left, e.clientY - r.top); if (i >= 0) o.onTap({ type: "table", i }); return; }
      fingers.set(e.pointerId, [e.clientX, e.clientY]); wake();
      if (fingers.size === 2) { mode = "pinch"; const [a, b] = [...fingers.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); return; }
      if (fingers.size > 2) return;
      moved = 0; last = [e.clientX, e.clientY]; vel = [0, 0]; painted = -1;
      if (ghost) { const p = floor(e.clientX, e.clientY); mode = p && Math.hypot(p[0] - ghost.x, p[1] - ghost.z) < 1.3 ? "ghost" : "pan"; return; }
      const i = edit ? -1 : plotUnder(e.clientX, e.clientY), t = i >= 0 ? pick(e.clientX, e.clientY) : null;
      mode = t && t.type === "plot" && o.canPaint(i) ? "paint" : "pan";
      if (mode === "paint") { painted = i; }
    };
    const move = (e) => {
      if (!fingers.has(e.pointerId)) return;
      if (room && room.on) { if (room.kind === "home") { const r = canvas.getBoundingClientRect(); room.move(e.clientX - r.left, e.clientY - r.top); } return; }
      const prev = fingers.get(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (mode === "pinch" && fingers.size >= 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch > 0) { wantD = dist = Math.max(minD, Math.min(maxD, wantD * pinch / d)); } pinch = d; pan((prev[0] + e.clientX) / 2, (prev[1] + e.clientY) / 2, e.clientX, e.clientY); return; }
      if (!last) return;
      moved = Math.max(moved, Math.hypot(e.clientX - last[0], e.clientY - last[1]));
      if (mode === "ghost") { const p = floor(e.clientX, e.clientY); if (p) moveGhost(p[0], p[1]); return; }
      if (moved < 7) return;
      if (mode === "paint") { const i = plotUnder(e.clientX, e.clientY); if (painted >= 0 && moved >= 7) { o.onPaint(painted, true); painted = -2 - painted; } if (i >= 0 && i !== -2 - painted) { painted = -2 - i; o.onPaint(i, false); } return; }
      if (mode === "pan") { pan(prev[0], prev[1], e.clientX, e.clientY); vel = [e.clientX - prev[0], e.clientY - prev[1]]; }
    };
    const up = (e) => {
      if (!fingers.delete(e.pointerId)) return;
      if (room && room.on) { if (room.kind === "home") { const r = canvas.getBoundingClientRect(), t = room.up(e.clientX - r.left, e.clientY - r.top, e.type === "pointerup"); if (t) o.onTap(t); } return; }
      if (mode === "pinch") { if (fingers.size === 1) { mode = "pan"; last = [...fingers.values()][0]; moved = 99; } else if (!fingers.size) mode = ""; return; }
      if (e.type === "pointerup" && moved < 7 && last) {
        if (ghost) { const p = floor(e.clientX, e.clientY); if (p && mode === "pan") moveGhost(p[0], p[1]); }
        else { const t = pick(e.clientX, e.clientY); if (t || edit) o.onTap(t); else { const p = floor(e.clientX, e.clientY); if (p && Math.abs(p[0]) < 9 && Math.abs(p[1]) < 9) goTo(me, p[0], p[1]); o.onTap(null); } }
      }
      mode = ""; last = null; o.onPaintEnd && o.onPaintEnd();
    };
    const wheel = (e) => { e.preventDefault(); if (room && room.on) return; wake(); wantD = Math.max(minD, Math.min(maxD, wantD * Math.exp(e.deltaY * .0012))); };
    canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); canvas.addEventListener("wheel", wheel, { passive: false });
    const noTouch = (e) => e.preventDefault(); canvas.addEventListener("touchstart", noTouch, { passive: false });

    /* ---------- 움직임 ---------- */
    let raf = 0, t0 = 0, hot = 0, dead = false;
    const wake = () => { hot = performance.now() + 2500; };
    const bounce = (t) => (t >= 1 ? 1 : 1 + Math.pow(2, -9 * t) * Math.sin((t * 9 - .75) * 2.1) * -1);
    function step(dt) {
      if (room && room.on) { uni.uT.value += reduce ? 0 : dt; if (room.step(dt)) renderer.shadowMap.needsUpdate = true; o.onRoom && o.onRoom(room); return; }
      const t = uni.uT.value += reduce ? 0 : dt;
      if (!fingers.size && (Math.abs(vel[0]) + Math.abs(vel[1]) > .3)) { const cx = W / 2, cy = H / 2, r = canvas.getBoundingClientRect(); pan(r.left + cx, r.top + cy, r.left + cx + vel[0], r.top + cy + vel[1]); vel[0] *= .9; vel[1] *= .9; }
      look.lerp(want, 1 - Math.exp(-dt * 7)); dist += (wantD - dist) * (1 - Math.exp(-dt * 9));
      cam.position.copy(look).addScaledVector(view, dist); cam.lookAt(look);
      cam.near = Math.max(1, dist - 25); cam.far = dist + 40; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      plots.forEach((q, i) => {
        if (q.grow < 1) { q.grow = Math.min(1, q.grow + dt * 2.2); q.soil.scale.setScalar(Math.max(.001, bounce(q.grow))); renderer.shadowMap.needsUpdate = true; }
        if (q.joy > 0) q.joy = Math.max(0, q.joy - dt * 1.2);
        if (q.st >= 0) { q.air = (q.air == null ? 1 + Math.random() * 6 : q.air) - dt; if (q.air < 0) { q.air = 5 + Math.random() * 7; aura(q); } }
        if (q.nod > 0) q.nod = Math.max(0, q.nod - dt * 1.8);
        if (q.crop) { if (q.pop < 1) { q.pop = Math.min(1, q.pop + dt * 1.6); renderer.shadowMap.needsUpdate = true; } const b = Math.max(.01, bounce(q.pop)) * q.size, hop = (q.ready && !reduce ? Math.max(0, Math.sin(t * 1.9 + i * 1.3)) ** 6 : 0) + Math.abs(Math.sin((q.joy || 0) * Math.PI * 2)) * 1.6, w = (q.ready ? hop * .05 - .02 + Math.sin(t * 2.4 + i) * .02 : Math.sin(t * 1.5 + i) * .018) * (reduce ? 0 : 1) + (q.nod || 0) * Math.sin((q.nod || 0) * 14) * .12; q.crop.scale.set(b * (1 - w), b * (1 + w), b * (1 - w)); q.crop.position.y = .1 + hop * .13; }
        if (q.hint) q.hint.position.y = .8 + (q.st ? .12 : 0) + Math.sin(t * 2.2 + i * .7) * .05;
      });
      Object.keys(shops).forEach((k) => { const q = shops[k]; if (q.m && q.pop < 1) { q.pop = Math.min(1, q.pop + dt * 1.1); q.m.scale.setScalar(Math.max(.01, bounce(q.pop))); renderer.shadowMap.needsUpdate = true; } if (q.bub) q.bub.position.y = 3.1 + Math.sin(t * 2.2) * .07; if (q.busy && k === "kitchen" && !reduce && Math.random() < dt * .8) { const m = sprite("heart"); m.scale.setScalar(.22); m.position.set(AT[k][0] + .5, 2.9, AT[k][1] - .3); m.userData = { v: [.1, .5, 0], t: 0, g: 0, life: 2, s: .22, soft: 1 }; scene.add(m); bitsFly.push(m); } });
      for (let i = bitsFly.length - 1; i >= 0; i--) { const m = bitsFly[i], u = m.userData; u.t += dt; const k = u.t / u.life; if (k >= 1) { scene.remove(m); m.material.dispose(); bitsFly.splice(i, 1); continue; } u.v[1] -= u.g * dt; m.position.x += u.v[0] * dt; m.position.y += u.v[1] * dt; m.position.z += u.v[2] * dt; m.scale.setScalar(u.s * (u.soft ? Math.min(1, k * 5) : 1)); m.material.opacity = k < .6 ? 1 : (1 - k) / .4; }
      if (talk) { const u = talk.userData; u.t += dt; const h = dist * .025 * bounce(Math.min(1, u.t * 3)); talk.scale.set(h * u.w, h, 1); talk.material.opacity = u.t < 2 ? 1 : Math.max(0, 1 - (u.t - 2) * 3); if (u.t > 2.4) { scene.remove(talk); talk.material.map.dispose(); talk.material.dispose(); talk = null; } }
      if (bob) bob.position.y = -.07 + Math.sin(t * 2.6) * .025 - (bob.userData.bite ? .12 + Math.abs(Math.sin(t * 16)) * .08 : 0);
      Object.values(finds).forEach((m, i) => { if (m.userData.pop < 1) { m.userData.pop = Math.min(1, m.userData.pop + dt * 1.8); m.scale.setScalar(Math.max(.01, bounce(m.userData.pop)) * 1.25); } const k = .5 + .5 * Math.sin(t * 2.6 + i * 1.7); m.userData.sp.material.opacity = k; m.userData.sp.scale.setScalar(.14 + k * .12); m.userData.sp.material.rotation = t * .8 + i; });
      if (gift && gift.visible && !reduce) { const k = Math.max(0, Math.sin(t * 2.2)) ** 8; gift.position.y = k * .16; gift.rotation.z = Math.sin(t * 17) * k * .09; }
      if (bal) { const u = bal.userData; u.t += dt; const a = u.t * .16; bal.position.set(Math.sin(a) * 6.2, 3 + Math.sin(u.t * .9) * .25 + Math.max(0, 1 - u.t / 2.5) ** 2 * 9, Math.sin(a * 1.7 + 1) * 3.6 - .5); bal.rotation.set(Math.sin(u.t * 1.1) * .07, FACE + Math.sin(u.t * .5) * .3, Math.sin(u.t * 1.4) * .06); }
      if (rain) { const p = rain.geometry.attributes.position.array; for (let i = 0; i < p.length; i += 6) { let y = p[i + 1] - dt * 11; if (y < 0) y += 9; p[i + 1] = y; p[i + 4] = y - .42; } rain.geometry.attributes.position.needsUpdate = true; }
      Object.values(deco).forEach((m) => { if (m.userData.bub) m.userData.bub.position.y = 2.9 + Math.sin(t * 2.2 + m.position.x) * .07; if (m.userData.shake > 0) { m.userData.shake = Math.max(0, m.userData.shake - dt * 1.6); m.rotation.z = Math.sin(m.userData.shake * 30) * m.userData.shake * .07; } if (m.userData.pop < 1) { m.userData.pop = Math.min(1, m.userData.pop + dt * 1.8); m.scale.setScalar(Math.max(.01, bounce(m.userData.pop))); renderer.shadowMap.needsUpdate = true; } if (m.userData.b) m.userData.b.rotation.z = -t * .7; });
      Object.values(actors).forEach((a) => {
        const dx = a.tx - a.x, dz = a.tz - a.z, d = Math.hypot(dx, dz), person = a.id[0] === "p" && a.id.length === 2; let y = 0, sq = 0;
        if (d > .03) {
          const sp = a.sp * (person && d > 4 ? 1.7 : 1), s = Math.min(d, sp * dt); a.x += dx / d * s; a.z += dz / d * s; turn(a, Math.atan2(dx, dz), dt * 9);
          a.hop += dt * (person ? 11 : a.kind === "cow" ? 6 : 8); const w = Math.abs(Math.sin(a.hop)); y = w * (person ? .11 : a.kind === "cow" ? .05 : .09); sq = (w - .5) * .07; a.body.rotation.z = Math.sin(a.hop) * .06;
        } else {
          a.body.rotation.z *= .85;
          if (a.face) { turn(a, Math.atan2(a.face[0] - a.x, a.face[1] - a.z), dt * 9); }
          else if (person || a.kind === "bee" || a.id === "v") turn(a, FACE, dt * 2);
          if (a.cheer && a.face) { a.cheer = 0; a.joy = 1; if (a.id === "p0") { burst("heart", AT.five[0], .9, AT.five[1], 10, .4); burst("spark", AT.five[0], .9, AT.five[1], 8, .3); } }
          sq = Math.sin(t * (person ? 2.1 : 1.7) + a.hop) * .014;
          if (!person) { a.wait -= dt; if (a.wait < 0 && !reduce) stroll(a); }
          if (person && a.face) { a.idle = (a.idle || 0) + dt; if (a.idle > 6) a.face = null; }
        }
        if (person && a.toolT > 0 && d < .1) { a.toolT -= dt; const c = cans[a.id[1]]; if (c.visible) { c.rotation.x = .5 + Math.sin(t * 6) * .08; if (a.toolT < 1) c.visible = false; } }
        if (a.joy > 0) { a.joy = Math.max(0, a.joy - dt * 1.3); y += Math.abs(Math.sin(a.joy * Math.PI * 2)) * .24; }
        a.g.position.set(a.x, 0, a.z); a.body.position.y = y; a.body.scale.set(1 - sq, 1 + sq, 1 - sq); a.body.rotation.y = a.dir;
        if (a.bub) a.bub.position.y = ({ hen: 1.05, sheep: 1.35, cow: 1.65, puppy: 1, bee: 1.35 }[a.kind] || 1.55) + Math.sin(t * 2.4 + a.hop) * .05;
      });
      for (let i = flies.length - 1; i >= 0; i--) { const f = flies[i], u = f.userData; u.t += dt; if (u.t < 0) continue; f.visible = true; const k = u.t / (u.drop ? .55 : 1.15); if (k >= 1) { scene.remove(f); f.material.dispose(); flies.splice(i, 1); continue; } if (u.drop) { f.position.y = u.y - k * k * 1.1; f.material.opacity = 1 - k * k; } else { f.position.y = u.y + (1 - Math.pow(1 - k, 3)) * 1.15; f.material.opacity = k < .6 ? 1 : 1 - (k - .6) / .4; } }
      if (!reduce) {
        clouds.forEach((c, i) => { c.position.x += Math.sin(t * .05 + i) * dt * .06; c.position.y += Math.sin(t * .4 + i * 2) * dt * .05; });
        puffs.forEach((p) => { p.userData.t = (p.userData.t + dt * .16) % 1; const k = p.userData.t; p.position.set(AT.house[0] + 1.06 + k * .7 + Math.sin(k * 7) * .1, 4.25 + k * 1.7, AT.house[1] - .6 - k * .2); p.scale.setScalar(.5 + k * 1.5); p.material.opacity = Math.min(1, k * 6) * (1 - k) * .75; });
        const fall = { winter: .5, spring: .4, autumn: .55, summer: 0 }[season];
        for (let i = 0; i < bits.n; i++) { const j = i * 3; bits.p[j] += (Math.sin(t * .7 + i) * .22 + (fall ? .1 : 0)) * dt; bits.p[j + 1] += fall ? -fall * (.7 + (i % 5) * .12) * dt : Math.sin(t * .9 + i * 1.3) * .2 * dt; bits.p[j + 2] += Math.cos(t * .5 + i * 1.7) * .2 * dt; if (bits.p[j + 1] < 0) { bits.p[j + 1] = 7.5; bits.p[j] = (Math.random() - .5) * 20; } }
        bits.g.attributes.position.needsUpdate = true;
        bits.m.opacity = season === "summer" ? night * (.6 + .4 * Math.sin(t * 2)) : .9;
      }
    }
    const turn = (a, to, k) => { let d = (to - a.dir) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; a.dir += d * Math.min(1, k); };
    let tier = 0, slowN = 0, seenN = 0;
    function frame(ts) {
      if (dead) return; raf = requestAnimationFrame(frame);
      // 만지는 동안은 화면 속도 그대로, 구경만 할 때는 초당 30장(배터리)
      if (ts - t0 < (ts < hot || flies.length || bitsFly.length > 4 || (room && room.on && (room.kind === "home" ? room.ghost() : S && S.cafe && S.cafe.run)) ? 12 : 31)) return;
      const gap = ts - t0, dt = Math.min(.05, gap / 1000 || .016), fast = ts < hot; t0 = ts; step(dt); paintAll();
      // 기기가 버거워하면(장면 사이가 길면) 화질을 한 단계씩 낮춤: 해상도 → 흐림 효과 끄기
      if (gap < 400 && tier < 2) { slowN = slowN * .92 + (gap > (fast ? 30 : 48) ? 1 : 0); if (++seenN > 45 && slowN > 6) { tier++; slowN = 0; seenN = 0; resize(); if (tier > 1) { sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } renderer.shadowMap.needsUpdate = true; } } }
    }
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !dead) { light(); t0 = performance.now(); raf = requestAnimationFrame(frame); } };
    document.addEventListener("visibilitychange", vis);
    light(); resize(); vis();

    return {
      sync, act, fx, say, reap, burst, fishing, setPlace, moveGhost,
      setEdit(v) { edit = v; }, enter,
      room: () => (room && room.on ? room : null),
      ghost: () => ghost,
      shake(id) { const m = deco[id]; if (m) m.userData.shake = 1; },
      balloonAt: () => (bal ? [bal.position.x, bal.position.y + 1.4, bal.position.z] : null),
      rotateGhost() { if (room && room.on && room.kind === "home") { room.rotate(); return; } if (ghost) { ghost.r = ((ghost.r || 0) + 1) % 4; moveGhost(ghost.x, ghost.z); } },
      center(x, z, zoom) { want.set(x, 0, z); if (zoom) wantD = Math.max(minD, Math.min(maxD, wantD * zoom)); wake(); },
      renderer, step, draw: paintAll,
      screen(x, y, z) { const v = new T.Vector3(x, y, z).project(cam), r = canvas.getBoundingClientRect(); return [(v.x + 1) / 2 * r.width + r.left, (1 - v.y) / 2 * r.height + r.top]; },
      plotAt, actors, AT,
      stop() {
        dead = true; cancelAnimationFrame(raf); Object.values(rooms).forEach((x) => x.stop()); if (post) post.stop(); pmrem.dispose(); if (envRT) envRT.dispose(); clearInterval(slow); clearInterval(sunT); ro.disconnect(); document.removeEventListener("visibilitychange", vis);
        scene.traverse((x) => { if (x.material) [].concat(x.material).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); if (x.geometry && !Object.values(G).includes(x.geometry)) x.geometry.dispose(); });
        Object.values(G).forEach((g) => g.dispose()); renderer.dispose(); renderer.forceContextLoss();
      },
    };
  }
  return { create, load, AT };
})();
