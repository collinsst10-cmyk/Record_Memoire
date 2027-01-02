/**
 * CREW MARBLE — 캡슐 연출의 「큰 한 방」(사용자 2027-01-01 「연출이 너무 조잡한데」): 화면이 어두워지고 목표로 다가간 뒤, 효과가 화면을 가르고, 맞는 순간 멈췄다가 흔들리고 파편과 빛이 남음
 *   CM.strike.ok()                     쓸 수 있는지(WebGL 이 없거나 움직임을 줄인 기기는 예전 연출)
 *   .aim(자리들, 배율, ms)              판 전체가 어두워지며 다가감 · .end() 원래대로
 *   .charge(자리) · .bolt(a, b) 젠이츠 · .beam(b) 아카자 · .ice(줄의 칸들) · .block(자리) 도우마 → 맞는 순간에 풀리는 약속
 *   빛과 기운은 WebGL 셰이더 한 장, 얼음 · 돌 · 불똥처럼 모양이 있는 것은 그 위의 캔버스. 자리는 모두 판 좌표(scene.tileXY)이고 화면 움직임(S)을 여기서 곱함
 *   휴대폰 발열: 연출이 도는 1~2초만 그리고 바로 지움
 */
(function (root) {
  const CM = root.CM, D = document, TAU = Math.PI * 2, SY = .574, cv = D.getElementById("board"), still = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, v) => a + (b - a) * v, out = (v) => 1 - (1 - clamp(v)) ** 3, io = (v) => ((v = clamp(v)), v * v * (3 - 2 * v)), rnd = (s) => { let x = s * 9301 + 49297; return () => (x = (x * 9301 + 49297) % 233280) / 233280; };

  /* ---------- 빛 · 기운(셰이더) ---------- */
  const NOISE = `precision highp float; float h(float n){return fract(sin(n*127.1+3.7)*43758.5453);} float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*vn(p);p=p*2.03+vec2(17.,9.);a*=.5;}return v;}
  float vor(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=vec2(h(i+g),h(i+g+37.));float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}return b-a;}
  float spikes(vec2 v,float n,float rad,float s,float th){float a=(atan(v.y,v.x)/6.2831853+.5)*n,i=floor(a),f=abs(fract(a)-.5),l=rad*(.35+.65*h(i+s*13.)),r=length(v);return smoothstep(0.,.05,th*(1.-r/l)-f);}
  `;
  // 셰이더 한 장: glow(본문) → { cv 캔버스, gl, U 값 자리 } 또는 null(WebGL 이 없음). summon.js 도 씀
  function glow(body) {
    const c = D.createElement("canvas"), g = c.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false }); if (!g) return null;
    const mk = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS) && !g.isContextLost()) console.warn("연출 셰이더", g.getShaderInfoLog(o)); return o; }, link = (b) => { const P = g.createProgram(); g.attachShader(P, mk(g.VERTEX_SHADER, VS)); g.attachShader(P, mk(g.FRAGMENT_SHADER, NOISE + b)); g.bindAttribLocation(P, 0, "p"); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return null; const V = {}; for (let i = 0; i < g.getProgramParameter(P, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(P, i).name; V[n.replace("[0]", "")] = g.getUniformLocation(P, n); } return { P, U: V }; }, one = link(body); if (!one) return null;
    g.useProgram(one.P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); return { cv: c, gl: g, U: one.U, P: one.P, link };
  }
  const VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const FS = `uniform vec2 R,A,B,L; uniform float K,T,S,G,H,Z,N,Q;
  float zig(float x,float s){float i=floor(x);return mix(h(i+s*31.),h(i+1.+s*31.),fract(x))-.5;}
  vec4 C=vec4(0); void add(vec3 c,float a){C.rgb+=c*a;} void over(vec3 c,float a){a=clamp(a,0.,1.);C=vec4(mix(C.rgb,c,a),max(C.a,a)*1.);}
  // 번개 한 줄기: 꺾인 길에서 떨어진 거리 / 굵기, y = 길 위의 자리
  vec2 road(vec2 p,vec2 a,vec2 b,float w,float amp,float s){vec2 d=b-a;float l=length(d);d/=l;float x=dot(p-a,d),y=dot(p-a,vec2(-d.y,d.x)),t=x/l,e=smoothstep(0.,.12,t)*smoothstep(1.,.86,t);float o=(zig(x/(S*1.9),s)*2.+zig(x/(S*.62),s+5.)*.75)*amp*e;float k=w*(.55+.75*h(floor(x/(S*.62))+s))*(t<0.||t>1.?0.:1.);return vec2(abs(y-o)/max(k,.001),t);}
  void bolt(vec2 p,vec2 a,vec2 b,float w,float amp,float s,float g,float al){vec2 r=road(p,a,b,w,amp,s);if(r.y<0.||r.y>g)return;float d=r.x;add(vec3(1.,.55,.05),exp(-d*.42)*.55*al);over(vec3(1.,.5,.02),smoothstep(1.55,1.2,d)*al);over(vec3(1.,.86,.18),smoothstep(1.1,.85,d)*al);over(vec3(1.,1.,.93),smoothstep(.62,.42,d)*al);}
  float cracks(vec2 g,float n,float rad,float s,float w){float r=length(g),a=(atan(g.y,g.x)/6.2831853+.5)*n,i=floor(a),f=fract(a)-.5-zig(r/(S*.55),i+s)*.62;float l=rad*(.45+.55*h(i+s*7.));return smoothstep(w,w*.35,abs(f)*r*6.28/n)*step(r,l)*smoothstep(l,l*.55,r);}
  void main(){vec2 p=vec2(gl_FragCoord.x,R.y*K-gl_FragCoord.y)/K,v=p-B;vec2 g=vec2(v.x,v.y/.574);float r=length(v),gr=length(g),fr=floor(T*20.);
   if(N<.5){ // 어둠: 빛나는 자리만 뚫림
     float l=exp(-pow(length((p-L)/vec2(1.,.8))/(S*Q),1.6)),e=length(p/R-.5);gl_FragColor=vec4(vec3(.008,.014,.05)*G*(1.-l),G*(1.-l*.92)*(.86+.3*e));return;}
   if(N<1.5){ // 숨죽임: 발밑에 불씨 하나
     float z=clamp(T/.3,0.,1.);add(vec3(1.,.74,.14),exp(-r/(S*(.35+.3*z)))*.9*z);add(vec3(1.,.9,.5),exp(-pow((gr-S*(2.4-2.1*z))/(S*.16),2.))*z*.8);}
   else if(N<2.5){ // 도착한 자리의 섬광(번개 한 줄은 그림으로)
     if(H>=0.){float f=exp(-H*5.);add(vec3(1.,.66,.1),exp(-r/(S*(1.5+3.*f)))*(.35+1.9*f));
       over(vec3(1.,.6,.05),spikes(v*vec2(1.,1.25),17.,S*6.5*(1.-exp(-H*30.)),2.,.34)*smoothstep(.3,.1,H));over(vec3(1.,.98,.8),spikes(v*vec2(1.,1.25),17.,S*5.*(1.-exp(-H*30.)),2.,.22)*smoothstep(.26,.1,H));
       float rr=S*6.*(1.-exp(-H*6.)),b=abs(gr-rr)/(S*(.75-.6*clamp(H*1.6,0.,1.)))+fbm(vec2(atan(g.y,g.x)*5.,H*4.))*1.3-.4;over(vec3(1.,.74,.16),smoothstep(1.,.3,b)*smoothstep(.5,.1,H)*.7);
       float c=cracks(g,11.,S*3.6*(1.-exp(-H*22.)),4.,S*.13),hot=smoothstep(1.15,.1,H);over(mix(vec3(1.,.35,.02),vec3(1.,.97,.7),hot),cracks(g,11.,S*3.5*(1.-exp(-H*22.)),4.,S*.075)*hot);
       for(int i=0;i<4;i++){float k=float(i),a=h(fr+k*7.)*6.28,l=S*(1.1+1.7*h(fr+k));vec2 o=B+vec2(cos(a),sin(a)*.5)*S*.5;bolt(p,o,B+vec2(cos(a+.5)*l,sin(a+.5)*l*.6),S*.06,S*.5,fr+k*5.,1.,step(.42,h(fr*2.+k))*smoothstep(1.1,.5,H)*step(.08,H));}}}
   else if(N<3.5){ // 충격파: 빨려 들어왔다가 하늘에서 내리꽂는 기운, 둥근 충격과 갈라진 바닥
     vec3 deep=vec3(.03,.16,.85),cy=vec3(.18,.72,1.),pk=vec3(.98,.36,.6);
     if(H<0.){float z=clamp(T/.3,0.,1.);for(int i=0;i<3;i++){float k=float(i),q=fract(z*1.3+k/3.),rr=S*4.2*(1.-q);float b=abs(gr-rr)/(S*.34*q+.01)+fbm(vec2(atan(g.y,g.x)*6.+T*9.,k))*1.1-.3;over(mix(deep,cy,q),smoothstep(1.,.4,b)*q);}
       add(cy,exp(-r/(S*(.4+.9*z)))*1.4*z);}
     float w=H<0.?S*.95*smoothstep(.2,.3,T):S*1.55*exp(-max(H-.05,0.)*5.5),by=H<0.?mix(-S,B.y,smoothstep(.2,.3,T)):B.y+S*.25;
     if(w>S*.04&&p.y<by+S){float fl=pow(clamp(1.-(by-p.y)/(S*2.6),0.,1.),3.),ww=w*(1.+fl*1.5)*sqrt(clamp((by+S*.5-p.y)/S,0.,1.)),n=fbm(vec2(p.x/S*2.4,p.y/S*.55-T*17.)),b=abs(v.x)/max(ww,.01)+(n-.5)*.95;
       add(deep*1.4,exp(-abs(v.x)/(w*1.5))*.8*step(p.y,by+S*.4));over(deep,smoothstep(1.12,.95,b));over(cy,smoothstep(.86,.7,b));over(vec3(.92,1.,1.),smoothstep(.52,.36,b));over(pk,smoothstep(.06,.02,abs(b-.95))*.9);}
     if(H>=0.){float f=exp(-H*4.5);add(vec3(.15,.5,1.),exp(-r/(S*(1.6+3.*f)))*(.3+1.8*f));
       over(cy,spikes(v*vec2(1.,1.2),21.,S*6.8*(1.-exp(-H*26.)),6.,.34)*smoothstep(.27,.08,H));over(vec3(1.),spikes(v*vec2(1.,1.2),21.,S*5.2*(1.-exp(-H*26.)),6.,.22)*smoothstep(.24,.08,H));
       float dr=S*5.2*(1.-exp(-H*5.)),dd=length(v*vec2(1.,1.12)+vec2(0.,S*.3)),rim=smoothstep(dr*.72,dr,dd)*step(dd,dr);over(mix(deep,cy,rim),rim*rim*smoothstep(.5,.08,H)*.85*step(v.y,S*1.6));
       for(int i=0;i<1;i++){float k=float(i),hh=H;if(hh>0.){float rr=S*(7.-k*1.3)*(1.-exp(-hh*5.)),b=abs(gr-rr)/(S*1.5*exp(-hh*2.))+fbm(vec2(atan(g.y,g.x)*(5.+k*2.),hh*5.+k*9.))*1.5-.5;over(mix(pk,cy,smoothstep(-.5,.9,b)),smoothstep(1.,.2,b)*smoothstep(.6,.1,hh)*.85);}}
       float hot=smoothstep(1.2,.15,H);over(mix(deep*1.3,vec3(.8,.97,1.),hot),cracks(g,13.,S*3.4*(1.-exp(-H*20.)),9.,S*.07)*hot*.8);}}
   else if(N<4.5){ // 얼음: 냉기가 줄을 따라 밀려가며 바닥이 얼어붙음(A 줄의 시작, B 끝, Z 진행)
     vec2 d=B-A;float l=length(d);d/=l;vec2 q=p-A;float x=dot(q,d),y=dot(q,vec2(-d.y,d.x)),t=x/l,en=clamp(t,0.,1.),fade=G;float e=abs(y)/(S*1.5)+max(-x,x-l)/(S*1.2)*step(0.,max(-x,x-l))+(fbm(p/S*1.1+3.)-.5)*1.1;float on=smoothstep(Z+.02,Z-.06,t)*smoothstep(1.,.7,e);
     vec2 gp=(p-A)/S;gp.y/=.574;float cr=vor(gp*.85);over(mix(vec3(.2,.55,.9),vec3(.75,.93,1.),fbm(gp*1.3)),on*.62*fade);over(vec3(.93,1.,1.),on*smoothstep(.05,.0,cr)*.55*fade);over(vec3(.9,.98,1.),smoothstep(.1,.0,abs(e-.84))*smoothstep(Z+.02,Z-.04,t)*.45*fade);
     float fx=(t-Z)*l/S,m=fbm(vec2(x/S*.7-T*7.,y/S*.8+T*.6)),hd=smoothstep(3.,.0,abs(fx+1.)+abs(y)/S*.7-m*1.9)*step(Z,1.15);over(mix(vec3(.3,.7,1.),vec3(.96,1.,1.),smoothstep(.35,.75,m)),hd*.95*fade);
     float mist=smoothstep(.42,.78,fbm(vec2(x/S*.45-T*.7,y/S*.6-T*.25)))*smoothstep(3.1,.6,abs(y+S*.35)/S)*smoothstep(Z+.05,Z-.1,t)*step(-.06,t);over(vec3(.72,.9,1.),mist*.6*fade);add(vec3(.12,.42,.8),exp(-abs(y)/(S*1.9))*smoothstep(Z+.1,Z-.1,t)*smoothstep(-.12,.02,t)*.45*fade);
     for(int i=0;i<16;i++){float k=float(i),tt=h(k*3.1)*1.,a=fract(T*.5+h(k));vec2 o=A+d*l*tt+vec2((h(k+9.)-.5)*S*3.,S*.8-a*S*3.6)-p;float s=S*(.1+.14*h(k+4.))*sin(a*3.14)*step(tt,Z);float st=max(0.,1.-abs(o.x)/max(s,.01))*max(0.,1.-abs(o.y)*5./max(s,.01))+max(0.,1.-abs(o.y)/max(s,.01))*max(0.,1.-abs(o.x)*5./max(s,.01));add(vec3(.85,.97,1.),st*2.*fade);}}
   else{ // 말 하나가 얼어붙는 순간
     float f=exp(-T*5.);add(vec3(.25,.65,1.),exp(-r/(S*(1.2+2.4*f)))*(.4+1.4*f)*G);over(vec3(.93,1.,1.),spikes(v*vec2(1.,1.15),15.,S*4.6*(1.-exp(-T*26.)),8.,.24)*smoothstep(.24,.06,T));float rr=S*4.*(1.-exp(-T*6.)),b=abs(gr-rr)/(S*.6*exp(-T*2.))+fbm(vec2(atan(g.y,g.x)*6.,T*3.))*1.4-.45;over(vec3(.7,.93,1.),smoothstep(1.,.45,b)*smoothstep(.6,.15,T));}
   gl_FragColor=vec4(min(C.rgb,vec3(1.6)),clamp(C.a,0.,1.));}`;
  let gl = null, glc = null, U = null, dead = false, base0 = null, progs = {};
  function build() { if (gl && !gl.isContextLost()) return true; if (dead) return false; const o = glow(FS); if (!o) { dead = true; gl = null; return false; } glc = o.cv; glc.className = "cast__c"; gl = o.gl; U = o.U; base0 = o; progs = {}; return true; }

  /* ---------- 모양이 있는 것(캔버스): 얼음 기둥 · 부서진 돌 · 불똥 ---------- */
  let sc = null, q = null;
  const poly = (p, c) => { q.fillStyle = c; q.beginPath(); p.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y))); q.closePath(); q.fill(); };
  function chunk(x, y, s, an, c, a) { q.save(); q.translate(x, y); q.rotate(an); q.globalAlpha = a; const t = s * (.34 + .3 * Math.abs(Math.sin(s * 91))); poly([[-s * 1.3, 0], [-s * .3, -t], [s * 1.2, -t * .3], [s * .5, t], [-s * .6, t * .8]], c[0]); poly([[-s * 1.3, 0], [-s * .3, -t], [s * 1.2, -t * .3], [-s * .1, -t * .1]], c[1]); poly([[s * 1.2, -t * .3], [s * .5, t], [-s * .1, -t * .1]], c[2]); q.restore(); }
  // 사용자가 만들게 한 효과 그림(effects/cast-*.webp). 맞는 점 · 바닥 줄의 자리는 그림 크기에 대한 몫
  const ART = {}, art = (n) => { if (!ART[n]) { const im = (ART[n] = new Image()); im.src = `effects/cast-${n}.webp?v=2`; if (im.decode) im.decode().then(() => { im.ok = true; }).catch(() => {}); else im.onload = () => { im.ok = true; }; } return ART[n]; };
  // 그림을 위아래로 부드럽게 나눈 것(하늘의 줄기 · 바닥의 불길). 잘린 자리가 보이지 않게
  const cut = {}; function part(n, k, y0, y1) { const id = n + k, im = art(n); if (cut[id] || !im.ok) return cut[id]; const c = D.createElement("canvas"), x = c.getContext("2d"); c.width = im.naturalWidth; c.height = im.naturalHeight; x.drawImage(im, 0, 0); const g = x.createLinearGradient(0, c.height * y0, 0, c.height * y1); g.addColorStop(0, k === "a" ? "#000" : "#0000"); g.addColorStop(1, k === "a" ? "#0000" : "#000"); x.globalCompositeOperation = "destination-in"; x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); return (cut[id] = c); }
  // 말을 가두는 얼음: 줄 그림에서 가장 큰 기둥 무리만 둥글게 떼어 냄
  function lump() { const im = art("vcool"); if (cut.lump || !im.ok) return cut.lump; const w = im.naturalWidth, h = im.naturalHeight, c = D.createElement("canvas"), x = c.getContext("2d"); c.width = w * .24; c.height = h * .56; x.drawImage(im, -w * .415, -h * .07); x.globalCompositeOperation = "destination-in"; const g = x.createRadialGradient(c.width * .5, c.height * .42, c.height * .2, c.width * .5, c.height * .42, c.height * .56); g.addColorStop(0, "#000"); g.addColorStop(.72, "#000"); g.addColorStop(1, "#0000"); x.fillStyle = g; const k = c.width * .5 / (c.height * .56); x.setTransform(k, 0, 0, 1, c.width * .5 * (1 - k), 0); x.fillRect(-c.width, 0, c.width * 3, c.height); return (cut.lump = c); }
  function pic(n, P, ax, ay, w, o = {}) { const raw = art(n), im = o.im || raw; if (!raw.ok || o.a <= 0) return; const h = w * raw.naturalHeight / raw.naturalWidth; q.save(); q.translate(P[0], P[1]); if (o.flip) q.scale(-1, 1); if (o.clip) { q.beginPath(); q.rect(-w, -ay * h + h * o.clip[0], w * 2, h * (o.clip[1] - o.clip[0])); q.clip(); } if (o.sy) q.scale(1, o.sy); q.globalAlpha = o.a ?? 1; if (o.lit) { q.globalCompositeOperation = "lighter"; } q.drawImage(im, -ax * w, -ay * h, w, h); q.restore(); }
  const ROCK = ["#4f4449", "#8d7f7c", "#2a2228"], ICE = ["#7cc6dd", "#f0fcff", "#3d8cac"];
  function make(n, seed, f) { const r = rnd(seed); return Array.from({ length: n }, () => f(r)); }
  // 튀어 나가는 것들: 처음 빠르고 곧 느려지며 떨어짐. h = 맞은 뒤 초
  function debris(o, h, S, P) {
    if (h < 0) return; for (const d of o.bits) { const k = 1 - Math.exp(-h * d.drag), x = P[0] + d.vx * k * S, y = P[1] + (d.vy * k + d.g * h * h) * S, a = clamp((d.life - h) * 4); if (a <= 0) continue;
      if (d.c) chunk(x, y, d.s * S, d.an + h * d.spin, d.c, a); else { const k2 = 1 - Math.exp(-Math.max(0, h - .05) * d.drag), x2 = P[0] + d.vx * k2 * S, y2 = P[1] + (d.vy * k2 + d.g * Math.max(0, h - .05) ** 2) * S, nx = -(y - y2), ny = x - x2, n = Math.hypot(nx, ny) || 1, w = d.s * S * a; q.globalAlpha = 1; poly([[x + nx / n * w, y + ny / n * w], [x + (x - x2) * .25, y + (y - y2) * .25], [x - nx / n * w, y - ny / n * w], [x2, y2]], d.col); } }
  }
  const spark = (col, far = 7) => (r) => { const a = r() * TAU, v = (.35 + .65 * r()) * far; return { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - v * .25, g: 2.5 + 3 * r(), drag: 4 + 3 * r(), s: .05 + .07 * r(), life: .35 + .5 * r(), col: col[Math.floor(r() * col.length)] }; };
  const stone = (c, far = 4.5) => (r) => { const a = r() * TAU, v = (.4 + .6 * r()) * far; return { vx: Math.cos(a) * v, vy: -Math.abs(Math.sin(a)) * v * .9 - 1.2, g: 7 + 3 * r(), drag: 3 + 2 * r(), s: .1 + .26 * r() * r(), life: .7 + .4 * r(), an: r() * 6, spin: (r() - .5) * 16, c }; };

  /* ---------- 화면 움직임 ---------- */
  let on = false, list = [], cam = null, dark = 0, darkTo = 0, last = 0, clock = 1, hold = 0, quake = 0, quakeT = 0, flash = 0, kick = 0, light = null, offT = 0, unit = 20;
  const W = () => innerWidth, V = () => innerHeight, map = ([x, y]) => [x * cam.z + cam.tx, y * cam.z + cam.ty];
  const spot = (x, y, z) => { const lim = (v, lo) => clamp(v, lo, 0); return { z, tx: lim(W() / 2 - x * z, W() * (1 - z)), ty: lim(V() * .54 - y * z, V() * (1 - z)) }; }; // 판 그림의 끝이 드러나지 않는 데까지
  const ok = () => !still.matches && !D.hidden && innerWidth > 0 && !(CM.app.scene && CM.app.scene.zoom() > 1.01) && build();
  function start() { clearTimeout(offT); if (on) return; on = true; CM.stage.free(true); cv.classList.add("is-cam"); D.body.classList.add("is-strike"); sc = D.createElement("canvas"); sc.className = "cast__c"; q = sc.getContext("2d"); D.body.append(glc, sc); cam = { z: 1, tx: 0, ty: 0, from: null, to: null, t: 1, ms: 1 }; dark = 0; clock = 1; hold = quake = flash = kick = 0; last = performance.now(); requestAnimationFrame(loop); }
  const late = (ms = 2600) => { clearTimeout(offT); offT = setTimeout(end, ms); }; // 무슨 일이 있어도 화면은 돌아옴
  function aim(P, z, ms = 260, o = {}) { if (o.keep) { if (!on || cam.bye) return; } else { start(); late(); } /* keep = 이미 도는 장면 안에서 다가가기만: 안전 시간을 건드리지 않고, 끝나는 중이면 안 함 */ const m = (k) => P.reduce((a, p) => a + p[k], 0) / P.length; unit = o.u || unit; cam.bye = false; cam.from = { z: cam.z, tx: cam.tx, ty: cam.ty }; cam.to = spot(m(0), m(1) - unit * (o.up ?? .6), z); cam.t = 0; cam.ms = ms; darkTo = o.dark ?? .8; if (!light) light = [m(0), m(1)]; light = [m(0), m(1)]; cam.r = o.r || 2.2; return CM.cast.wait(ms); }
  function end() { clearTimeout(offT); if (!on || !cam || cam.bye) return; cam.bye = true; darkTo = 0; list.forEach((o) => { o.bye = true; o.cues = null; }); cam.from = { z: cam.z, tx: cam.tx, ty: cam.ty }; cam.to = { z: 1, tx: 0, ty: 0 }; cam.t = 0; cam.ms = 300; }
  function stop() { on = false; list = []; cam = null; light = null; glc.remove(); sc.remove(); sc = q = null; cv.style.transform = ""; cv.classList.remove("is-cam"); D.body.classList.remove("is-strike"); }
  function hit(o, power) { o.hit = o.t; if (!power) return; /* 조용한 효과는 흔들지 않음 */ hold = .085; quake = power; quakeT = 0; flash = o.glare ?? (o.soft ? .25 : 1); kick = o.soft ? .4 : 1; if (navigator.vibrate) try { navigator.vibrate(30); } catch (e) { /* 진동 없음 */ } }
  function loop(now) {
    if (!on) return; const real = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; let dt = real; if (hold > 0) { hold -= real; dt = 0; }
    if (cam.t < 1) { cam.t = Math.min(1, cam.t + real * 1000 / cam.ms); const k = io(cam.t); for (const a of ["z", "tx", "ty"]) cam[a] = mix(cam.from[a], cam.to[a], k); } else if (cam.bye) return stop();
    dark += (darkTo - dark) * (1 - Math.exp(-real * (cam.bye ? 12 : 11))); kick *= Math.exp(-real * 9); flash *= Math.exp(-real * (hold > 0 ? 6 : 20)); quakeT += real; if (hold <= 0) quake *= Math.exp(-real * 7.5);
    const sx = Math.sin(quakeT * 71) * quake, sy = Math.cos(quakeT * 57) * quake, kz = 1 + kick * .07, [lx, ly] = light ? map(light) : [W() / 2, V() / 2], base = { ...cam }; cam.z *= kz; cam.tx = lx - (lx - cam.tx) * kz + sx; cam.ty = ly - (ly - cam.ty) * kz + sy;
    cv.style.transform = `translate(${cam.tx}px, ${cam.ty}px) scale(${cam.z})`; list = list.filter((o) => { o.t += dt; if (!o.struck && o.at != null && o.t >= o.at) { o.struck = true; hit(o, o.power); } return o.t < o.end && !(cam.bye && o.t > o.at + .05 && dark < .03); }); draw(); Object.assign(cam, { z: base.z, tx: base.tx, ty: base.ty }); requestAnimationFrame(loop);
  }
  function draw() {
    const w = W(), v = V(), K = Math.min(1.25, root.devicePixelRatio || 1), D2 = Math.min(2, root.devicePixelRatio || 1), S = unit * cam.z; if (glc.width !== Math.round(w * K) || glc.height !== Math.round(v * K)) { glc.width = Math.round(w * K); glc.height = Math.round(v * K); } if (sc.width !== Math.round(w * D2) || sc.height !== Math.round(v * D2)) { sc.width = Math.round(w * D2); sc.height = Math.round(v * D2); }
    gl.viewport(0, 0, glc.width, glc.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform2f(U.R, w, v); gl.uniform1f(U.K, K); gl.uniform1f(U.S, S); const L = map(light); gl.uniform2f(U.L, ...L); gl.uniform1f(U.Q, cam.r); gl.uniform1f(U.N, 0); gl.uniform1f(U.G, dark); gl.drawArrays(gl.TRIANGLES, 0, 3);
    q.setTransform(D2, 0, 0, D2, 0, 0); q.clearRect(0, 0, w, v); const bye = cam.bye ? clamp(dark / .5) : 1;
    const spotOf = (v) => map(typeof v === "function" ? v() : v);
    for (const o of list) { const A = spotOf(o.a || o.b), B = spotOf(o.b); if (o.k) { more(o, S, A, B, w, v, K, bye); continue; } gl.uniform2f(U.A, ...A); gl.uniform2f(U.B, ...B); gl.uniform1f(U.T, o.t); gl.uniform1f(U.H, o.hit != null ? o.t - o.hit : -1); gl.uniform1f(U.Z, o.go ? o.go(o.t) : 0); gl.uniform1f(U.G, clamp((o.end - o.t) * 4) * bye); gl.uniform1f(U.N, o.n); gl.drawArrays(gl.TRIANGLES, 0, 3); q.save(); sc.style.opacity = bye; if (o.solid) o.solid(o, S, A, B); q.restore(); q.globalAlpha = 1; }
    if (flash > .02) { const g = q.createRadialGradient(...L, 0, ...L, w * .75); g.addColorStop(0, "#fff"); g.addColorStop(1, flashC); q.globalAlpha = flash * .62; q.fillStyle = g; q.fillRect(0, 0, w, v); q.globalAlpha = 1; }
  }
  // js/blow.js 의 효과: 저마다 셰이더 하나(처음 쓸 때 만듦) + 캔버스. 그리고 나면 원래 프로그램으로
  const PRE = `uniform vec2 R,A,B,P[12];uniform float K,T,S,G,H,Z,M;uniform vec3 c1,c2,c3;vec4 C=vec4(0);void add(vec3 c,float a){C.rgb+=c*a*G;}void over(vec3 c,float a){a=clamp(a,0.,1.)*G;C=vec4(mix(C.rgb,c,a),max(C.a,a));}
  // 물감처럼 세 겹: f 0 = 가장자리, 1 = 한가운데
  void ink(float f,vec3 a,vec3 b,vec3 c,float al){add(b,exp(min(f,0.)*3.2)*.3*al*step(f,0.));over(a,smoothstep(0.,.08,f)*al);over(b,smoothstep(.24,.34,f)*al);over(c,smoothstep(.58,.7,f)*al);}
  void star(vec2 v,float h,float n,float far,float s,vec3 a){over(a,spikes(v*vec2(1.,1.2),n,far*(1.-exp(-h*28.)),s,.34)*smoothstep(.28,.08,h)*step(0.,h));over(vec3(1.),spikes(v*vec2(1.,1.2),n,far*.78*(1.-exp(-h*28.)),s,.2)*smoothstep(.24,.06,h)*step(0.,h));}
  void wave(vec2 g,float h,float far,float w,vec3 a,vec3 b){if(h<0.)return;float gr=length(g),rr=far*(1.-exp(-h*5.)),f=1.-abs(gr-rr)/(w*exp(-h*1.8))+(fbm(g/max(gr,.01)*3.+vec2(h*4.,far))-.5)*1.6;over(a,smoothstep(0.,.3,f)*smoothstep(.62,.12,h)*.85);over(b,smoothstep(.45,.75,f)*smoothstep(.5,.1,h)*.9);}
  `;
  const KIND = {}, hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  function ready(k) { if (!(k in progs)) { const b = KIND[k].fs; progs[k] = b ? base0.link(PRE + "void main(){vec2 p=vec2(gl_FragCoord.x,R.y*K-gl_FragCoord.y)/K,u=(p-B)/S,ua=(p-A)/S,g=vec2(u.x,u.y/.574);" + b + "gl_FragColor=vec4(min(C.rgb,vec3(1.5)),clamp(C.a,0.,1.));}") : null; gl.useProgram(base0.P); } return progs[k]; }
  function more(o, S, A, B, w, v, K, bye) {
    const g = ready(o.k), D3 = KIND[o.k], h = o.hit != null ? o.t - o.hit : -1, pts = (o.pts || []).slice(0, 12).map(map), al = clamp((o.end - o.t) * 4) * bye; if (g) { const V = g.U, f = (n, x) => V[n] && gl.uniform1f(V[n], x), f2 = (n, x) => V[n] && gl.uniform2f(V[n], ...x); gl.useProgram(g.P); f2("R", [w, v]); f("K", K); f("S", S); f("T", o.t); f("H", h); f("G", al); f("Z", o.go ? o.go(o.t) : o.z || 0); f("M", pts.length); f2("A", A); f2("B", B); if (V.P && pts.length) gl.uniform2fv(V.P, pts.concat(Array(12 - pts.length).fill([-9999, -9999])).flat()); ["c1", "c2", "c3"].forEach((n, i) => { const c = (o.col || D3.col || [])[i]; if (c && V[n]) gl.uniform3f(V[n], ...hex(c)); }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.useProgram(base0.P); }
    q.save(); q.globalAlpha = 1; if (D3.solid) D3.solid({ o, S, A, B, pts, h, al, q, w, v }); q.restore(); q.globalAlpha = 1;
  }
  function play(k, o) { const d = KIND[k], x = { k, at: d.at, end: d.end, power: d.power, glare: d.glare, go: d.go, ...o }; x.bits = d.bits ? d.bits() : []; const p = go(x, (o.col && o.col[1]) || d.flash || "#ffffff"); p.item = x; return p; } // 맞는 순간에 풀리는 약속
  let flashC = "#fff"; const go = (o, c) => { start(); late(Math.max(2600, o.end < 7 ? o.end * 1000 + 700 : 0)); flashC = c || flashC; o.t = 0; list.push(o); return CM.cast.wait((o.at || 0) * 1000); };

  /* ---------- 효과 ---------- */
  const X = { KIND, play, ready(k) { if (build()) ready(k); }, tool: { art, pic, part, lump, clamp, mix, out, io, rnd, poly, debris, spark, stone, make, TAU, SY }, ok, aim, end, warm() { ["scooter", "vbreak", "vcool", "block", "dash", "top", "home", "hand", "mirror", "toxin", "vrain", "vleech", "vweb", "vban", "vswap", "balloon", "lock", "ttakji", "twice", "slip", "umbrella", "yoyo", "horn", "cure", "bookmark", "vhalf", "vwipe", "vsleep"].forEach(art); if (CM.castle) CM.castle.load(); }, get on() { return on; } };
  X.charge = (b) => go({ n: 1, b, end: .5 });
  const BX = .5036, BY = .834, SX = .497, SYY = .607; // 번개가 땅에 닿는 점 · 충격파가 터지는 점
  X.bolt = (a, b) => { list = list.filter((o) => o.n !== 1); return go({ n: 2, a, b, at: .13, end: 1.4, power: 14, bits: make(40, 5, spark(["#ffe45c", "#fff7c4", "#ffb01f"], 8)), solid(o, S, A, B) { // 조용히 멈췄다가 한 줄로 내달림 → 바닥의 불길만 남음
    const h = o.hit != null ? o.t - o.hit : -1, im = part("scooter", "a", .74, .84), g = clamp(o.t / .1), al = h < 0 ? 1 : h < .07 ? 1 : clamp((.5 - h) * 3) * (Math.floor(h * 22) % 3 ? 1 : .25);
    if (im && al > 0) { const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), iw = im.width, ih = im.height, y0 = .05 * ih, len = (BY - .05) * ih, k = L / len, kx = Math.max(k * .62, S * 7 / iw) * (h > .05 && Math.floor(h * 22) % 2 ? -1 : 1); q.save(); q.translate(A[0], A[1]); q.rotate(Math.atan2(dy, dx) - Math.PI / 2); q.beginPath(); q.rect(-iw, -S, iw * 2, L * g + S); q.clip(); for (const [a2, c2] of [[1, "source-over"], [.5, "lighter"]]) { q.globalAlpha = al * a2; q.globalCompositeOperation = c2; q.setTransform(q.getTransform()); q.save(); q.scale(kx, k); q.drawImage(im, -BX * iw, -y0); q.restore(); } q.restore(); } // 출발 칸에서 도착 칸까지 곧은 한 줄
    if (h >= 0) { const w = S * 9.5; pic("scooter", B, BX, BY, w, { im: part("scooter", "b", .6, .76), a: clamp((1.05 - h) * 2.2) }); if (h < .1) pic("scooter", B, BX, BY, w * 1.08, { im: part("scooter", "b", .6, .76), a: .6, lit: 1 }); } debris(o, h, S, B); } }, "#ffd94a"); };
  X.beam = (b) => go({ n: 3, b, at: .31, end: 1.7, power: 18, bits: make(34, 3, spark(["#8fe4ff", "#ffffff", "#ff86b4"], 9)).concat(make(12, 8, stone(ROCK, 7))), solid(o, S, A, B) { const h = o.hit != null ? o.t - o.hit : -1; if (h >= 0) { const k = 1 - Math.exp(-h * 15), w = S * 13 * (.45 + .6 * k + h * .16); pic("vbreak", B, SX, SYY, w, { a: clamp((.85 - h) * 2.6), sy: 1.1 }); if (h < .1) pic("vbreak", B, SX, SYY, w * 1.08, { a: .55, lit: 1, sy: 1.1 }); } debris(o, h, S, B); } }, "#6fd0ff");
  // 도우마: 그림의 바닥 줄을 고른 줄에 맞추고(반대로 기운 줄은 저절로 뒤집힘), 세로로 잘라 앞에서부터 차례로 솟게 함
  const I0 = [137 / 2496, 471 / 1664], I1 = [2309 / 2496, 1529 / 1664];
  X.ice = (P) => { const n = P.length - 1, sx = (P[n][0] - P[0][0]) / n, sy = (P[n][1] - P[0][1]) / n, lo = [P[0][0] - sx * .7, P[0][1] - sy * .7], hi = [P[n][0] + sx * .7, P[n][1] + sy * .7], up = lo[1] < hi[1], go1 = (t) => clamp(t / .42) * 1.25; /* up = 시작이 위쪽 끝 */ const bits = make(50, 21, (k) => ({ ...(k() < .5 ? spark(["#ffffff", "#c9f1fb", "#86d3ea"], 6)(k) : stone(ICE, 4)(k)), t: k() }));
    return go({ n: 4, a: lo, b: hi, at: .4, end: 7, power: 12, go: go1, solid(o, S, A, B) { const im = art("vcool"), U = up ? A : B, V2 = up ? B : A, N = 26; if (im.ok) { const iw = im.naturalWidth, ih = im.naturalHeight, x0 = I0[0] * iw, y0 = I0[1] * ih, dx = (I1[0] - I0[0]) * iw, dy = (I1[1] - I0[1]) * ih, ax = (V2[0] - U[0]) / dx, d = Math.abs(ax) * 1.75, bx = (V2[1] - U[1] - d * dy) / dx;
      for (let i = 0; i < N; i++) { const f = (i + .5) / N, px = f * iw, t = clamp((px - x0) / dx), z = (o.t - (up ? t : 1 - t) * .34) / .15; if (z <= 0) continue; const g = z < 1 ? out(z) * 1.13 : 1 + .13 * Math.exp(-(z - 1) * 3.2), yb = y0 + dy * (px - x0) / dx + ih * .05; q.save(); q.transform(ax, bx, 0, d, U[0] - ax * x0, U[1] - bx * x0 - d * y0); q.translate(0, yb); q.scale(1, g); q.translate(0, -yb); q.drawImage(im, i * iw / N, 0, iw / N + 1, ih, i * iw / N, 0, iw / N + 1, ih); q.restore(); } }
      for (const k of bits) debris({ bits: [k] }, o.t - k.t * .36 - .05, S, [mix(A[0], B[0], k.t), mix(A[1], B[1], k.t) - S]); } }, "#d5f6ff"); };
  X.block = (b) => go({ n: 5, b, at: .1, end: 7, power: 9, bits: make(40, 13, (k) => (k() < .6 ? spark(["#ffffff", "#9fdcff"], 7)(k) : stone(ICE, 4.5)(k))), solid(o, S, A, B) { const im = lump(); if (im) for (const [x, y, w, t, f] of [[-.85, .15, 3.4, .03, 1], [.95, .2, 3.1, .05, 0], [0, .55, 4.4, 0, 0], [-1.25, .95, 2.3, .07, 0], [1.2, 1, 2.4, .08, 1]]) { const z = (o.t - t) / .12; if (z <= 0) continue; const g = z < 1 ? out(z) * 1.16 : 1 + .16 * Math.exp(-(z - 1) * 3), W2 = w * S, h = W2 * im.height / im.width; q.save(); q.translate(B[0] + x * S, B[1] + y * S); q.scale(f ? -1 : 1, g); q.drawImage(im, -W2 / 2, -h * .84, W2, h); q.restore(); } debris(o, o.t - .1, S, B); } }, "#d5f6ff");
  X.dim = (v = .78) => { start(); late(); cam.r = .01; cam.bye = false; light = light || [W() / 2, V() / 2]; darkTo = v; }; // 이름이 뜨는 동안 미리 어둡게
  CM.strike = X; CM.glow = glow;
})(globalThis);
