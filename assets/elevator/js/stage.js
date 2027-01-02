/**
 * 심야 승강기 — 화면 그리기(WebGL). 구운 그림(scripts/elevator/scene.py) 위에 사람 그림을 세움
 * 좌표는 m: x 옆 · y 복도 쪽 깊이(0 = 문) · z 높이. 눈은 y = -E, 높이 EH — scene.py 와 같은 값이어야 함
 * 복도는 등마다 그림 한 장이라 등을 따로 끄고 켤 수 있음(light[0..4] 등, light[5] 비상구)
 * 사람은 앞모습 한 장을 꼭짓점 셰이더로 걷게 함(다리 · 팔 · 몸 흔들림), 목 늘이기 · 고개 꺾기도 여기서
 */
window.EV = window.EV || {};
EV.stage = (function () {
  const E = 1.9, EH = 1.5, DW = 1.3, DH = 2.15, M = .07;
  /* 사람 색(2026-12-31, 연구팀 17 분석과 콜린스 참고 화면): 그림은 그대로 두고 살색을 잿빛으로 빼고 낮춤 · 옷은 색을 조금 빼고 가장 밝은 주름만 누름 · 문 앞에서만 점이 조금 굵어짐(온몸 DOTS 점) · 윤곽은 가장자리와 발만 안개에 섞음. 예전 색은 주소 뒤에 ?old */
  const REF = !/[?&]old\b/.test(location.search), DOTS = 290; if (REF) document.documentElement.classList.add("ref");
  /** 사람마다: 살색을 더 낮추는 값(얼굴 그림이 유난히 밝은 사람). 3 은 이를 누렇게 누름 */
  const TONE = { cello: .7, "cello-x": .7, "guard-x": 3, "guard-z": 3 }, tone = (f) => REF ? TONE[f.who] || 1 : 0;
  const GRADE = `vec3 grade(vec3 c,float h,float t){float k_=0.,l=dot(c,vec3(.3,.59,.11)),s=(c.r-c.b)/max(c.r,.02),w=smoothstep(.16,.3,s)*smoothstep(mix(.26,.12,h),mix(.42,.24,h),c.r)*smoothstep(mix(.5,.2,h),mix(.62,.32,h),c.g/max(c.r,.02));if(t>2.){k_=smoothstep(.5,.68,l)*(1.-smoothstep(.16,.3,s))*h;t=1.;}
    vec3 k=mix(vec3(l),c,.76),f=mix(vec3(l),c,.38)*vec3(1.01,1.,.975);k*=(l>.40?.40+(l-.40)*.5:l)/max(l,.02);f*=(l>.34?.34+min(l-.34,.18)*.72+max(l-.52,0.)*.3:l)*1.03*t/max(l,.02);return mix(mix(k,f,w),vec3(.40,.35,.23),k_);}`;
  /* 주민의 얼굴(캐릭터팀 1, 콜린스 「일반 사람들 얼굴까지 뭉개놔서 귀신인지 끝까지 헷갈린다」 2026-12-31): 문 앞에서 사람인지 얼굴로 가릴 수 있게, 주민의 머리만 원래 그림의 점을 그대로 읽고(DOTS 로 다시 자르지 않음)
     눈썹 · 눈 · 입의 진하기를 지키고, 불룩함의 빛이 이목구비를 덮지 않게 하고, 살빛을 조금 남김. 괴물(-x · -z · 변한 뒤의 turn)은 잿빛 그대로 */
  const HUMAN = new Set("park doyun granny guard hood walker jogger cello nurse mover grandpa dad florist quilt mask turnm nun nun-1 nun-2 nun-3 nun-4 nun-p carry carry-z".split(" ")), RAW = /^(rope|sliver|pb-hair|pb-crawl|mask)/, human = (f) => !RAW.test(f.who === "turnm" ? f.rig : f.who) ? 2 : REF && HUMAN.has(f.who) && !(f.style && f.style.face === -1) ? 1 : 0;
  /* 피처럼 새빨간 점은 색을 빼지 않음(빨간 마스크의 입, 캐릭터팀 11) */
  const LIVE = `vec3 live(vec3 c,float t){float l=dot(c,vec3(.3,.59,.11));vec3 v=mix(vec3(l),c,mix(.64,1.15,smoothstep(.62,.8,(c.r-max(c.g,c.b))/max(c.r,.02))));return v*(l>.42?.42+(l-.42)*.62:l)/max(l,.02)*t;}`;
  const ROWS = 270, SS = 3;                                              // 도트 화면의 세로 점 수 · 점 하나를 몇 번 재서 평균 낼지
  const LY = [1.9, 5.1, 8.3, 11.5, 14.7];
  const V = "?v=148";
  /* 복도 그림: 이름 → t 세로 · w 가로 화면의 [그림 이름, 가로/세로 비율, 벽과 바닥이 만나는 선(그림 반 너비의 비율), 열리는 옆문의 가운데 깊이 m, 문 반 너비 m, 문 위 끝(없으면 2.07, 세로 화면 기준)], wet 바닥에 등을 얼마나 비출지. 소실점은 늘 위에서 42% */
  const HALLS = {
    h01: { t: ["h01t-", .64, 1.45, 4.85, .68], w: ["h01w-", 1.37, .79, 4.33, .39, 2.18], wet: .45 }, h02: { t: ["h02t-", .627, 1.38, 4.8, .6], w: ["h02w-", 1.37, .79, 4.33, .39, 2.18], wno: "LR", wet: .3, no: "LR" }, h03: { t: ["h03t-", .64, 1.55, 5.37, .73, 2.07], w: ["h03w-", 1.37, .79, 4.33, .39, 2.18], wno: "LR", wet: .3, no: "L", box: [.6483, .5444, .7844, .6241, 3.9] },
    h04: { t: ["h04t-", .646, 1.155, 3.08, .47, 2.12], w: ["h04w-", 1.37, .79, 4.33, .39, 2.18], wet: .5, mist: 1 }, h05: { t: ["h05t-", .637, 1.2, 2.75, .52, 2.05], w: ["h05w-", 1.37, .79, 4.33, .39, 2.18], wno: "LR", wet: .3 }, h06: { t: ["h06t-", .64, 1.15, 2.6, .54, 1.97], w: ["h06w-", 1.37, .79, 4.33, .39, 2.18], wno: "LR", wet: .3 }, h07: { t: ["h07t-", .633, 1.36, 4.8, .6], w: ["h07w-", 1.37, .79, 4.33, .39, 2.18], wno: "LR", wet: .35, no: "LR" },
    h08: { t: ["h08t-", .648, 1.3, 4.41, .58, 2.14], w: ["h08w-", 1.37, .79, 4.3, .44, 2.17], wet: .3, no: "L" }, h19: { t: ["h19t-", .637, 1.36, 4.45, .64, 2.14], w: ["h19w-", 1.37, .79, 4.33, .39, 2.18], wet: .2 },
    h09: { t: ["h09t-", 0.64, 1.55, 4.8, 0.6], w: ["h09w-", 1.37, .79, 4.33, .39, 2.18], wet: 0.25, no: "LR", wno: "LR" }, h10: { t: ["h10t-", 0.643, 1.14, 2.59, 0.57, 2.1], w: ["h10w-", 1.37, .79, 4.33, .39, 2.18], wet: 0.4, wno: "LR" }, h11: { t: ["h11t-", 0.621, 1.55, 4.57, 0.67, 2.21], w: ["h11w-", 1.37, .79, 4.33, .39, 2.18], wet: 0.15 }, h12: { t: ["h12t-", 0.627, 1.336, 3.07, 0.62, 2.06], w: ["h12w-", 1.37, .79, 4.33, .39, 2.18], wet: 0.4, no: "R" }, h13: { t: ["h13t-", 0.64, 1.65, 4.8, 0.6], w: ["h13w-", 1.37, .79, 4.33, .39, 2.18], wet: 0.35, no: "LR", wno: "LR" }, h14: { t: ["h14t-", 0.63, 1.56, 4.8, 0.6], w: ["h14w-", 1.37, .79, 4.33, .39, 2.18], wet: 0.35, no: "LR", wno: "LR" }, h15: { t: ["h15t-", 0.637, 1.3, 3.41, 0.5, 2.17], w: ["h15w-", 1.37, .79, 4.33, .39, 2.18], wet: 0.5, no: "L" }, h16: { t: ["h16t-", 0.621, 1.64, 4.8, 0.6], w: ["h16w-", 1.37, .79, 4.33, .39, 2.18], wet: 0.3, no: "LR", wno: "LR" },
    /* 뜻밖의 장소(화면팀 12): 세로만. hue 그곳의 색 빛이 남는 정도(잿빛을 덜 씌움) · aisle 옆문 대신 가로 통로로 윤곽이 지나감 · front box 가 그 앞의 의자 · snow 눈이 내림(2 면 왼쪽 창에서 바람에 실려 옴) */
    h31: { t: ["h31t-", .6072, 1.6, 4.8, .6], wet: 0, no: "LR", hue: .55, snow: 1 }, h32: { t: ["h32t-", .5625, 1.72, 6.2, .6], wet: 0, no: "LR", hue: .55, aisle: 1, front: 1, box: [0, .5, 1, .9102, 5.6] },
    h33: { t: ["h33t-", .5, 1.72, 4.8, .6], wet: 0, no: "LR", hue: .55 }, h34: { t: ["h34t-", .5625, 1.9, 4.8, .6], wet: 0, no: "LR", hue: .55 }, h35: { t: ["h35t-", .5, 1.9, 4.8, .6], wet: 0, no: "LR", hue: .4 }, h36: { t: ["h36t-", .47, 1.78, 4.8, .6], wet: 0, no: "LR", hue: .75, snow: 2 },
    /* 1층 로비: h40 새벽 · h41 안개(끝 화면과 같은 그림, scripts/elevator/lobby.py). 세로만 */
    h40: { t: ["h40t-", .6028, 3.2, 4.8, .6], wet: 0, no: "LR", hue: .4 }, h41: { t: ["h41t-", .6028, 3.2, 4.8, .6], wet: 0, no: "LR", hue: .6 },
  };      // no 옆문을 쓸 수 없는 쪽 · mist 먼 곳의 안개 · box 옆문 앞을 가리는 짐 [왼, 위, 오른, 아래, 깊이 m]. w 가 없으면 컴퓨터에서는 h01 을 씀
  let WALL = 1.2, art4 = [1, .42, .42, 0], tallNow = false, HN = "h01t-", SIDE = { y: 4.85, h: .68 };
  /** 그림을 늘이지 않고 문 너비만큼 가운데를 잘라 씀(그림이 모자랄 때만 늘임) */
  function setHall(n) { const k = tallNow ? "t" : "w"; let H = HALLS[n]; if (!H || !H[k] || !hung(H[k][0])) H = HALLS.h01; MIST = H.mist || 0; HUE = H.hue || 1; BOX = tallNow && H.box; FRONT = H.front; SNOW = H.snow; const A = H[k], w = Math.min(1, (DW + 2 * M) * KX / (2.707 * A[1])); HN = A[0]; WALL = (DW / 2 + M) * A[2] / w; art4 = [w, .42, .42 * Math.min(1, (TOP + .05 - EH) / 1.137), H.wet]; SIDE = { y: A[3], h: A[4], top: EH + ((A[5] || 2.07) - EH) * .42 / art4[2] }; }
  /* 복도 그림은 처음에 h01 만 받고 나머지는 뒤에서 받아 둠. 그래픽 메모리에는 지금 층 · 다음 층 것만 올림 */
  /* 함께 하기: 휴대폰마다 화면 비율이 달라 KX · WALL · TOP 이 다름. 판을 계산하는 동안(js/duo.js)은 두 휴대폰이 방장의 값(lens)을 쓰고, 그릴 때는 자기 값으로 옮겨 그림(fit) */
  let lens = null; const kx = () => (lens ? lens.kx : KX), room = (k) => { const H = HALLS[st.hall] && HALLS[st.hall].t ? HALLS[st.hall] : HALLS.h01, A = H.t, w = Math.min(1, (DW + 2 * M) * k.kx / (2.707 * A[1])); return { WALL: (DW / 2 + M) * A[2] / w, SIDE: { y: A[3], h: A[4], top: EH + ((A[5] || 2.07) - EH) / Math.min(1, (k.top + .05 - EH) / 1.137) }, aisle: !!H.aisle }; };
  /** 방장의 자리를 내 화면으로: 문 앞은 문 너비를, 벽 쪽은 내 벽을 따름. 되돌리는 함수를 돌려줌 */
  function fit(k) { if (!k || Math.abs(k.kx - KX) < 1e-4) return () => {}; setHall(st.hall); const w = room(k).WALL, r = WALL / w, was = [...new Set(st.figs)].map((f) => [f, f.x]); for (const [f, x] of was) if (x) f.x = x * (1 + (r - 1) * Math.min(1, Math.abs(x) / w)); return () => { for (const [f, x] of was) f.x = x; }; }
  let SNOW = 0, FRONT = 0, HUE = 1, MIST = 0, BOX = null; const got = {}, want = (n) => { const H = HALLS[n], A = H && H[tallNow ? "t" : "w"]; return A && A[0]; };
  function fetchHall(n) { const p = want(n); if (!p || p.startsWith("h01") || got[p]) return got[p] && got[p].all; const names = [0, 1, 2, 3, 4, 5].map((i) => p + i).concat(HALLS[n].box && tallNow ? p + "box" : []), o = got[p] = { im: null, on: false }; o.all = Promise.all(names.map((f) => load(`img/hall/${f}.webp${V}`).then((i) => [f, i]))).then((a) => { o.im = a; }).catch(() => { delete got[p]; }); return o.all; }
  const hung = (p) => p.startsWith("h01") || !!(got[p] && got[p].on);
  /** 다음 층 그림을 한 번에 한 장씩 올리고(now 면 모두), 안 쓰는 것은 내림 */
  function hang(now) {
    const keep = [want(st.hall), want(st.next)]; for (const p in got) if (got[p].on || got[p].n) if (!keep.includes(p)) { for (const [f] of got[p].im) { gl.deleteTexture(tex[f]); delete tex[f]; } got[p].on = false; got[p].n = 0; }
    for (const n of [st.hall, st.next]) if (want(n) && !got[want(n)]) fetchHall(n);
    for (const p of keep) { const o = p && got[p]; if (!o || !o.im || o.on) continue; do { const [f, i] = o.im[o.n || 0]; up(f, i); o.n = (o.n || 0) + 1; o.on = o.n >= o.im.length; } while (now && !o.on); if (!now) return; }
  }
  let gl, cv, S = 100, CX = 0, CY = 0, W = 0, H = 0, PR = 1, KX = 1, wide = false, TOP = 2.6, art, lay, dot = 1, pHall, pTex, pFig, grid, quad, tex = {}, near = true, UP = 0, dw = 0;      // UP 층이 지나갈 때 지금 그리는 층이 올라간 높이(m)
  const st = { light: [1, 1, 1, 1, 1, 1], tint: [1, 1, 1], hall: "h01", cab: 1, door: 0, shake: 0, sx: 0, sy: 0, figs: [], items: [], marks: [], cold: 0, dim: 0, t: 0 };

  /* 잿빛(기획팀 3, 콜린스가 보낸 원작 화면과 비교): 복도 그림의 초록 · 노랑을 빼고 중간 밝기를 눌러 등과 바닥에 비친 빛만 남김. gr 0 예전 색 ~ 1. 사람은 색을 조금만 뺌 */
  const GREY = "uniform float gr;vec4 out_(vec3 c){vec3 v=pow(c,vec3(.4545));float l=dot(v,vec3(.3,.59,.11));vec3 w=mix(v,vec3(l)*vec3(1.02,1.,.95),.62*gr);return vec4(w*mix(1.,mix(.6,1.12,smoothstep(.3,.72,l)),gr),1.);}";
  const VS = "attribute vec2 p;uniform vec4 r;varying vec2 u;void main(){u=p;gl_Position=vec4(mix(r.xy,r.zw,p),0.,1.);}";
  // 복도: 등 그림은 제곱근으로 저장돼 있어 제곱해서 더함
  const FS_HALL = `precision mediump float;${GREY}varying vec2 u;uniform sampler2D a0,a1,a2,a3,a4,a5;uniform float l[6];uniform vec3 tint;uniform vec2 vv;uniform vec4 geo;uniform vec4 cam;uniform vec4 art;uniform vec4 box;uniform vec4 low;uniform vec2 eye;vec2 A(vec2 p){float e=.3144;return vec2((p.x-.5)*art.x+.5,p.y<e?art.y-(e-p.y)/e*art.z:art.y+(p.y-e)/(1.-e)*(1.-art.y));}
    vec2 P;
    vec3 q(sampler2D s){vec3 c=texture2D(s,P).rgb;return c*c;}
    void main(){P=vec2(u.x,mix(vv.x,vv.y,u.y));
    vec2 m=vec2((P.x-.5)*geo.x,geo.y*(geo.z-P.y));                     /* 소실점에서 떨어진 거리(m) */
    float K=clamp(max(abs(m.x)/cam.w,max(-m.y/1.5,m.y/1.0)),0.,1.);     /* 그 점의 가까움 0~1 */
    m=m*(1.-K*cam.z/1.9)-cam.xy*K;float dk=1.;
    if(low.w>0.){float k=max(max(abs(m.x)/box.w,.02),max(-m.y/1.5,m.y/box.z)),z=1.5+(m.y>0.?m.y/box.y:m.y)/k,b=low.x-low.y*(1.9/k-1.9);dk=1.-smoothstep(b-low.z*1.6,b+low.z*.6,z);}     /* 승강기 문에서 새어 나온 빛의 위 경계(js/red.js 의 legs) */
    if(eye.x!=0.){float q=m.x-eye.x;K=max(abs(q)/(q>0.?eye.y-eye.x:eye.y+eye.x),max(-m.y/1.5,m.y/1.6));m.x=q+eye.x*min(K,1.);}          /* 몸을 옆으로 기울여 본 복도(st.eye m). 벽은 눈에서 벽까지의 거리대로 밀림 */
    if(box.x!=0.){float Y=m.y>0.?m.y*box.y:m.y,f=1.5-box.x,c=box.z+box.x;                    /* 승강기가 box.x 만큼 내려간 자리에서 본 복도: 가까운 곳은 많이, 먼 곳은 적게 올라감 */
      K=abs(m.x)/box.w;if(Y<0.&&f>0.)K=max(K,-Y/f);if(Y>0.&&c>0.)K=max(K,Y/c);Y-=box.x*clamp(K,.1,1.);m.y=Y>0.?Y/box.y:Y;}
    P=A(vec2(m.x/geo.x+.5,geo.z-m.y/geo.y));
    vec3 c=(q(a0)*l[0]+q(a1)*l[1]+q(a2)*l[2]+q(a3)*l[3]+q(a4)*l[4])*tint+q(a5)*l[5]*mix(1.,.5,gr);c*=dk;
    c*=.92;c=c/(1.+c*.3);gl_FragColor=out_(c);}`;
  const FS_TEX = "precision mediump float;varying vec2 u;uniform sampler2D a0;uniform vec4 uv;uniform vec4 k;void main(){vec4 c=texture2D(a0,mix(uv.xy,uv.zw,u));gl_FragColor=vec4(c.rgb*k.rgb*c.a,c.a)*k.a;}";
  const VS_FIG = `attribute vec2 p;uniform vec4 r;uniform vec4 rig;uniform vec4 walk;uniform vec4 bend;uniform vec4 box;varying vec2 u;varying vec2 wp;varying float g;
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
      g=v;vec2 o=vec2(q.x*rig.w+.5,q.y);wp=vec2(mix(box.x,box.z,o.x),mix(box.y,box.w,o.y));
      gl_Position=vec4(mix(r.xy,r.zw,o),0.,1.);}`;
  const FS_FIG = `${REF ? "#extension GL_OES_standard_derivatives : enable\n" : ""}precision highp float;varying vec2 u;varying vec2 wp;varying float g;uniform vec4 gap;uniform vec4 gap2;uniform sampler2D a0;uniform vec4 k;uniform vec4 m;uniform vec4 la;uniform vec4 lb;uniform vec2 dn;uniform vec2 nr;uniform vec2 lo;uniform vec4 fc;vec2 uv_(){vec2 v=vec2(u.x,1.-u.y);
    ${REF ? "\n#ifdef GL_OES_standard_derivatives\nif(dn.x>0.){vec2 o=(floor(gl_FragCoord.xy/3.)+.5)*3.-gl_FragCoord.xy;v+=dFdx(v)*o.x+dFdy(v)*o.y;}\n#endif\n" : ""}return dn.x>0.?(floor(v*dn)+.5)/dn:v;}
    vec4 px_(){vec2 v=uv_();if(dn.x<=0.)return texture2D(a0,v);vec2 e=.22/dn;vec4 s=vec4(0.);for(int i=0;i<4;i++){vec4 c=texture2D(a0,v+e*vec2(i<2?-1.:1.,i==0||i==2?-1.:1.));s+=vec4(c.rgb*c.a,c.a);}return vec4(s.rgb/max(s.a,.01),step(2.,s.a));}
    ${GRADE}${LIVE}
    vec4 face_(){vec2 v=vec2(u.x,1.-u.y);vec4 c=texture2D(a0,v);vec3 s=vec3(0.);float n=0.;for(int i=0;i<4;i++){vec4 q=texture2D(a0,v+fc.yz*(i<2?vec2(i==0?-1.:1.,0.):vec2(0.,i==2?-1.:1.)));s+=q.rgb*q.a;n+=q.a;}c.rgb=clamp(c.rgb+(c.rgb-s/max(n,.01))*.55*step(3.5,n),0.,1.);return vec4(c.rgb,step(.5,c.a));}
    float A_(float x,float y){return texture2D(a0,uv_()+vec2(x,y)*nr).a;}
    float rim_(){return 1.;}
    vec3 N_(){vec2 d=vec2(A_(1.,0.)-A_(-1.,0.)+A_(.45,0.)-A_(-.45,0.),A_(0.,-1.)-A_(0.,1.)+A_(0.,-.45)-A_(0.,.45));return normalize(vec3(-d*.9,1.));}
    void main(){float dk=1.;if(gap.w>.5){float X=wp.x*gap2.x;if(X>gap.x){float s=gap.x/X,yc=-1.9+(gap2.y+1.9)*s,zc=1.5+(wp.y-1.5)*s;if(yc<gap.y||yc>gap.z||zc>gap2.z||wp.y<0.)discard;}else if(gap.w>1.5)discard;dk=mix(1.,gap2.w,smoothstep(gap.x-.35,gap.x+.12,X));}
    if(fc.x>1.5){                                                                   /* 정해진 그림체로 미리 구운 그림(RAW 에 없는 모두, 굽는 코드 scripts/elevator/haze.py · haze_game.py): 그림이 이미 어둡고 흐리니 빛은 고르게, 어두워질 때도 까만 구멍이 되지 않게 */
      vec4 c=texture2D(a0,vec2(u.x,1.-u.y));if(c.a<.5)discard;vec3 n=N_();${EV.relief.GLSL}float v=clamp(dot(k.rgb,vec3(.3,.59,.11))*2.2,0.,1.);v=sqrt(v);vec3 q=c.rgb*mix(1.,clamp(lum,.7,1.25),.3)*mix(1.,dk,.8);q=mix(vec3(.022,.023,.021),q,v)*mix(1.,.86,m.z)*mix(1.,1.-smoothstep(lo.x-lo.y*1.6,lo.x+lo.y*.6,g),step(.0001,lo.y));
      float a=k.a*mix(1.,smoothstep(m.x,0.,g),step(.001,m.x));gl_FragColor=vec4(q*a,a);return;}
    float hd=fc.x*smoothstep(fc.w-.004,fc.w+.004,g);vec4 c=hd>.5?face_():px_();if(m.w>.1)c.rgb=mix(grade(c.rgb,smoothstep(.79,.82,g),m.w),live(c.rgb,m.w>1.5?1.14:mix(1.,m.w,.6)*1.14),fc.x*(.45+.55*hd));vec3 q=c.rgb*c.rgb*dk;float top=mix(mix(.2,1.3,pow(g,1.7)),(1.-smoothstep(lo.x-lo.y*1.6,lo.x+lo.y*.6,g))*.95,step(.0001,lo.y));
    vec3 n=normalize(mix(N_(),vec3(0.,0.,1.),.72*hd));${EV.relief.GLSL}q*=k.rgb*top*lum;q=mix(q,vec3(dot(q,vec3(.3,.6,.1))),m.y*(1.-fc.x*smoothstep(.8,.92,(q.r-max(q.g,q.b))/max(q.r,.001))));q=q/(1.+q*.38);float a=c.a*k.a*mix(1.,smoothstep(m.x,0.,g),step(.001,m.x))*mix(1.,(.3+.7*smoothstep(0.,.2,g))*rim_(),step(m.x,.001)*m.z);
    gl_FragColor=vec4(pow(q,vec3(.4545))*a,a);}`;
  const FS_BLOB = "precision mediump float;varying vec2 u;uniform vec4 k;void main(){vec2 d=(u-.5)*2.;float a=smoothstep(1.,.1,length(d))*k.a;gl_FragColor=vec4(k.rgb*a,a);}";
  // 도트: 크게 그린 그림을 점마다 평균 내고 색 단계를 줄임(4x4 점무늬)
  const FS_DOT = `precision highp float;varying vec2 u;uniform sampler2D a0;uniform vec2 n;uniform float g;
    float b2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
    void main(){vec2 c=floor(u*n);vec3 q=vec3(0.);for(int j=0;j<3;j++)for(int i=0;i<3;i++)q+=texture2D(a0,(c+(vec2(float(i),float(j))+.5)/3.)/n).rgb;q=pow(q/9.,vec3(g));
    float d=b2(c*.5)*.25+b2(c);q=floor(q*30.+d*.8+.1)/30.;gl_FragColor=vec4(q,1.);}`;
  const VS_SIDE = `attribute vec2 p;uniform vec4 ab;uniform vec4 zr;uniform vec4 scr;uniform vec4 vp;uniform float ky;uniform float up;varying vec3 q;varying vec2 u;
    void main(){vec2 a=mix(ab.xy,ab.zw,p.x);float z=mix(zr.x,zr.y,p.y),w=(1.9+a.y)/1.9,Z=z>1.5?(z-1.5)*ky:z-1.5;u=p;q=vec3(scr.x,mix(zr.z,zr.w,p.x),z);
    gl_Position=vec4(vp.x*w+a.x*vp.z,vp.y*w+(Z+up)*vp.w,0.,w);}`;
  /* 옆문 자리의 벽 한 칸. 점마다 눈에서 문틀 너머로 선을 그어 무엇에 닿는지 계산함: 문틀 두께 · 방(바닥 · 벽) · 안쪽으로 열린 문짝.
     room = (벽 x, 문 앞 모서리 y, 먼 모서리 y, 문 높이) · leaf = (열린 각도, 문 너비, 0 방 / 1 문짝, 0). 문짝은 닫혀 있던 자리의 복도 그림을 그대로 입힘 */
  const FS_SIDE = `precision highp float;${GREY}varying vec3 q;varying vec2 u;uniform sampler2D a0,a1,a2,a3,a4,a5;uniform float l[6];uniform float ky;uniform vec3 tint;uniform vec4 room;uniform vec4 leaf;uniform vec3 lamp;uniform vec4 geo;uniform vec4 art;vec2 A(vec2 p){float e=.3144;return vec2((p.x-.5)*art.x+.5,p.y<e?art.y-(e-p.y)/e*art.z:art.y+(p.y-e)/(1.-e)*(1.-art.y));}
    vec2 P;vec3 s(sampler2D t){vec3 c=texture2D(t,P).rgb;return c*c;}
    float X,n,h,Zt;
    void main(){X=room.x;n=room.y;h=room.z;Zt=room.w;vec3 D=vec3(X,q.y+1.9,(q.z>1.5?(q.z-1.5)*ky:q.z-1.5));
    vec2 v=vec2(sin(leaf.x),cos(leaf.x)),H=vec2(X,n+1.9);float dv=D.x*v.y-D.y*v.x,t=(H.x*v.y-H.y*v.x)/dv,r=(H.x*D.y-H.y*D.x)/dv,z=1.5+D.z*t;
    if(leaf.z>.5){                                                       /* 문짝 */
      if(t<.999||r<0.||r>leaf.y||z<.0||z>Zt)discard;
      float yr=n+r,zr=z>1.5?1.5+(z-1.5)/ky:z,d=1.9/(1.9+yr);P=A(vec2(q.x*d/geo.x+.5,geo.z-(zr-1.5)*d/geo.y));
      vec3 c=(s(a0)*l[0]+s(a1)*l[1]+s(a2)*l[2]+s(a3)*l[3]+s(a4)*l[4])*tint+s(a5)*l[5]*mix(1.,.5,gr);
      c*=.92*(1.-.55*smoothstep(0.,.7,leaf.x)*(.4+.6*r/leaf.y));c=c/(1.+c*.3);gl_FragColor=out_(c);return;}
    if(q.y>h){                                                          /* 그림의 손잡이가 문틀까지 튀어나와 있어, 문이 열리면 그 자리를 위쪽 문틀로 덮음 */
      if(abs(q.z-1.06)>.2)discard;float d=1.9/(1.9+q.y);P=A(vec2(q.x*d/geo.x+.5,geo.z-(q.z+.42-1.5)*d/geo.y));vec3 c=(s(a0)*l[0]+s(a1)*l[1]+s(a2)*l[2]+s(a3)*l[3]+s(a4)*l[4])*tint+s(a5)*l[5]*mix(1.,.5,gr);c*=.92;c=c/(1.+c*.3);gl_FragColor=out_(c);return;}
    float J=.1,tj=(h+1.9)/D.y,tf=D.z<0.?-1.5/D.z:99.,tc=D.z>0.?(Zt-1.5)/D.z:99.,m=min(tj,min(tf,tc));vec3 c;
    if(D.x*m<X+J){                                                       /* 문틀 두께: 먼 옆면 · 문턱 · 위 */
      float e=(D.x*m-X)/J;c=lamp*(m==tj?1.5-.5*e:m==tf?.9:.35);c+=vec3(.06,.042,.016)*e;if(m==tj&&(e<.12||e>.88))c*=.45;
    }else{                                                               /* 방 안: 희미한 노란 불 하나, 안으로 갈수록 어두움 */
      float ty=(h+1.5+1.9)/D.y,tx=(X+2.6)/X;m=min(min(ty,tx),tf);vec3 Q=vec3(0.,-1.9,1.5)+D*m,L=vec3(X+1.7,h+.3,2.3)-Q;float w=1./(1.+dot(L,L)*1.3);
      vec3 b=m==tf?vec3(.5,.33,.16)*(mod(Q.y*5.,1.)<.09?.55:1.):Q.z<.12?vec3(.2,.13,.06):vec3(.62,.45,.2)*(mod((m==ty?Q.x:Q.y)*6.,1.)<.12?.82:1.);
      c=b*(w*.62+.008)*mix(1.,.16,smoothstep(.25,1.05,Q.x-X));if(m!=tf&&Q.z<.16&&Q.z>.12)c*=.4;if(m==tf){float g=abs((Q.x-X)*v.y-(Q.y-n)*v.x);c*=mix(.35,1.,smoothstep(0.,.3,g));}
      c*=mix(.45,1.,smoothstep(X,X+.7,Q.x));}
    gl_FragColor=out_(c);}`;
  // 부서지는 천장 · 바닥(js/breach.js). 겉면은 조각이 원래 있던 자리의 복도 그림(o)을 입고, 깨진 면은 콘크리트 색(o.w)
  const VS_SHARD = `attribute vec4 p;attribute vec4 q;uniform vec4 vp;uniform float up;varying vec4 o;varying float sh;
    void main(){float w=(1.9+p.y)/1.9;o=q;sh=p.w;gl_Position=vec4(vp.x*w+p.x*vp.z,vp.y*w+(p.z+up)*vp.w,0.,w);}`;
  const FS_SHARD = `precision highp float;${GREY}varying vec4 o;varying float sh;uniform sampler2D a0,a1,a2,a3,a4,a5;uniform float l[6];uniform float ky;uniform vec3 tint;uniform vec4 geo;uniform vec4 art;vec2 A(vec2 p){float e=.3144;return vec2((p.x-.5)*art.x+.5,p.y<e?art.y-(e-p.y)/e*art.z:art.y+(p.y-e)/(1.-e)*(1.-art.y));}
    vec2 P;vec3 s(sampler2D t){vec3 c=texture2D(t,P).rgb;return c*c;}
    float n1(vec3 v){return fract(sin(dot(floor(v),vec3(12.9,78.2,37.7)))*43758.5);}
    void main(){vec3 c;if(o.w>.001){float g=.72+.3*n1(o.xyz*42.)+.3*n1(o.xyz*90.);c=(o.w>.19&&o.w<.21?vec3(1.,.52,.3):vec3(1.05,1.,.9))*o.w*sh*g*tint;}
      else{float d=1.9/(1.9+o.y),z=o.z>0.?o.z/ky:o.z;P=A(vec2(o.x*d/geo.x+.5,geo.z-z*d/geo.y));c=((s(a0)*l[0]+s(a1)*l[1]+s(a2)*l[2]+s(a3)*l[3]+s(a4)*l[4])*tint+s(a5)*l[5]*mix(1.,.5,gr))*sh;}
      c*=.92;c=c/(1.+c*.3);gl_FragColor=out_(c);}`;
  // 조각으로 나눈 사람(js/body.js). 자리는 이미 계산돼 오고 여기서는 원근 · 비침만
  const VS_MESH = `attribute vec4 p;attribute vec4 q;uniform vec4 r;uniform vec4 zz;varying vec2 u;varying vec2 wp;varying float g;varying float sh;
    void main(){u=vec2(p.z,1.-p.w);wp=vec2(p.x,p.y*zz.x+zz.y);g=q.z;sh=q.y;gl_Position=vec4(mix(r.xy,r.zw,vec2(p.x*q.x,(wp.y-1.5+zz.z)*q.x+1.5)),0.,1.);}`;
  const FS_MESH = FS_FIG.replace("varying float g;", "varying float g;varying float sh;").replace("q*=k.rgb*top*lum;", "q*=k.rgb*top*lum*sh*sh;").replace("uniform vec2 nr;", "uniform sampler2D a1;").replace(/float A_[^\n]*\n[^\n]*\n[^\n]*\n/, "float rim_(){return .45+.55*smoothstep(0.,.45,texture2D(a1,uv_()).b);}\nvec3 N_(){vec3 t=texture2D(a1,uv_()).rgb;vec2 d=(t.xy-.502)*2.;return vec3(d,sqrt(max(0.,1.-dot(d,d))));}\n");
  let pShard, pMesh, vbo, pSide, pBlob, pDot, fbo, fboTex, zbuf;

  function prog(v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    gl.bindAttribLocation(p, 0, "p"); gl.bindAttribLocation(p, 1, "q"); gl.linkProgram(p);
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace("[0]", ""); u[a] = gl.getUniformLocation(p, a); }
    return { p, u };
  }
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
  function up(name, img) {
    if (tex[name]) gl.deleteTexture(tex[name]); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    tex[name] = t; if (/^[bv]:/.test(name)) { src[name] = img; const r = "n" + name; if (tex[r]) { gl.deleteTexture(tex[r]); delete tex[r]; } if (!wait.length) setTimeout(soon, 400); wait.push(name); }
  }
  /** 문을 잡는 손도 GRADE 와 같은 잿빛으로(피는 그대로) */
  let AC; const ash = (i) => { const c = AC || (AC = document.createElement("canvas")), g = c.getContext("2d", { willReadFrequently: true }); c.width = i.width; c.height = i.height; if (i instanceof ImageData) g.putImageData(i, 0, 0); else g.drawImage(i, 0, 0); const m = g.getImageData(0, 0, c.width, c.height), d = m.data;
    for (let k = 0; k < d.length; k += 4) { if (!d[k + 3] || d[k + 1] < d[k] * .5) continue; const l = d[k] * .3 + d[k + 1] * .59 + d[k + 2] * .11, q = (l > 60 ? 60 + (l - 60) * .56 : l) / Math.max(l, 1); for (let j = 0; j < 3; j++) d[k + j] = (l + (d[k + j] - l) * .45) * q; } g.putImageData(m, 0, 0); return c; };
  /** 불룩함 그림(js/relief.js)은 처음 그릴 때 한 번 만듦 */
  const wait = [], soon = () => { const n = wait[0]; if (n) { puffy(n); wait.shift(); } if (wait.length) setTimeout(soon, 70); };          // 첫 화면을 보는 동안 한 장씩 미리(걸어오는 도중에 버벅이지 않게)
  const src = {}, puffy = (n) => { if (!tex["n" + n]) up("n" + n, EV.relief.map(src[n], n[0] === "v" ? src[n].height / 4 : 0)); return "n" + n; };
  const need = [], imgs = [];
  /** 코드로 그린 그림 올리기(화면이 되살아날 때도 다시 올림) */
  /** 이미 올린 그림의 점만 갈아 끼움(크기 같음. 불룩함 그림은 그대로) */
  const patch = (n, i) => { if (!tex[n]) return; gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, i); };
  const put = (n, i) => { const o = imgs.find((x) => x[0] === n); if (o) o[1] = i; else imgs.push([n, i]); up(n, i); }, img = (n) => (imgs.find((x) => x[0] === n) || [])[1];
  for (const H of [HALLS.h01]) for (const k of ["t", "w"]) for (let i = 0; i < 6; i++) need.push([H[k][0] + i, `img/hall/${EV.lite ? H.t[0] : H[k][0]}${i}.webp`]);          // lite 테스트판: 가로 복도 그림을 올리지 않아 세로 그림을 대신 씀
  need.push(...["crawl", "crawl-reach", "crawl-face", "granny-b-f"].map((n) => ["w:" + n, `img/who/${n}.webp`]));          // 새 괴물 29~31 과 머리가 돌아오는 할머니(캐릭터팀 3 · 4)
  need.push(["w:mask-m1", "img/who/mask-m1.webp"], ["w:mask-m2", "img/who/mask-m2.webp"], ["w:mask-m3", "img/who/mask-m3.webp"], ["w:mask-grab", "img/who/mask-grab.webp"], ["w:mask-run", "img/who/mask-run.webp"]);          // 빨간 마스크가 마스크를 내리는 두 장(캐릭터팀 11). 셋의 크기가 같아야 함
  need.push(...EV.feign.PICS.map((n) => ["w:" + n, `img/who/${n}.webp`]));          // 사람인 척하다 달려드는 좀비(캐릭터팀 16, js/feign.js)
  need.push(...EV.burst.PICS);          // 벽 · 난간에서 튀어나오는 사람(화면팀 16)
  need.push(...["nun-1", "nun-2", "nun-3", "nun-4", "nun-p", "nun-p-m1", "nun-p-m2"].map((n) => ["w:" + n, `img/who/${n}.webp`]));          // 진짜 수녀가 가까이 오며 밝아지는 얼굴 · 척하는 수녀(캐릭터팀 6 nun5, scripts/elevator/nun5.py)
  need.push(["w:blink", "img/who/blink.webp"]);          // 등이 깜박이면 와 있는 사람(기획팀 3, 330-4). 그림체가 정해지면 파일만 바꿈
  need.push(...["gasp", "drag-drop", "drag", "drag-edge"].map((n) => ["w:" + n, `img/who/${n}.webp`]));          // 소리 없이 비명 지르는 남자 · 끊기며 기는 주민(연구팀 19). 굽는 법은 공유 폴더 people/gasp/src/style.py
  need.push(...["sliver", "nurse-b", "nurse-x", "park-b", "hood-b", "guard-b", "guard-x", "guard-z", "mover-b", "jogger-b", "jogger-x"].map((n) => ["w:" + n, `img/who/${n}.webp`]));          // 등을 돌리고 선 주민들(js/haunt.js 의 crowd)
  need.push(["w:hood-x", "img/who/hood-x.webp"]);          // 두고 온 배달 기사가 돌아왔을 때의 얼굴(js/back.js)
  need.push(["w:dart", "img/who/dart.webp"]);          // 구석에 서 있다 뛰어오는 남자(361b-1, 처음부터 새 그림체)
  need.push(["w:dog", "img/who/dog.webp"], ["w:hand", "img/who/hand.webp"], ["w:hand-up", "img/who/hand-up.webp"], ["w:mover-m1", "img/who/mover-m1.webp"], ["w:mover-m2", "img/who/mover-m2.webp"], ["w:jogger-z", "img/who/jogger-z.webp"], ["w:granny-z", "img/who/granny-z.webp"], ["w:granny-b-z", "img/who/granny-b-z.webp"]);
  need.push(["w:carry-z", "img/who/carry-z.webp"], ["v:carry-z", "img/walk/carry-z.webp"]); need.push(["w:parcel", "img/who/parcel.webp"], ["w:parcel-s", "img/who/parcel-s.webp"], ...["arm", "arm-s", "case-s"].map((n) => ["w:" + n, `img/who/${n}.webp`]));
  need.push(["br:drop", "img/breach/drop.webp"], ["br:rise", "img/breach/rise.webp"]);          // 천장 · 바닥을 뚫고 나온 사람(js/breach.js)
  need.push(["cab", "img/cab.webp"], ["door", "img/door.webp"], ["mid", "img/cab-mid.webp"]);

  const first = ([n]) => /^(cab|door|mid)$/.test(n) || n.startsWith(tallNow ? "h01t" : "h01w");
  /** 받다가 끊기면 두 번까지 다시 */
  const again = (s, n = 2) => load(s).catch((e) => { if (!n) throw e; return new Promise((ok) => setTimeout(ok, 700)).then(() => again(s, n - 1)); });
  const take = async ([n, s]) => { const i = await again(s + V); imgs.push([n, i]); up(n, i); if (n.startsWith("v:")) EV.vid.ready[n.slice(2)] = true; if (/^w:drag(-edge)?$/.test(n)) { const c = document.createElement("canvas"), q = c.getContext("2d"); c.width = i.width; c.height = i.height; q.translate(i.width, 0); q.scale(-1, 1); q.drawImage(i, 0, 0); put(n + "-m", c); } const b = n.startsWith("w:") && EV.body.cut(n.slice(2), i); if (b) put("b:" + n.slice(2), b); if (n === "w:miss-b") { put("w:miss-w", i); put("b:miss-w", EV.body.cut("miss-w", i)); }          // 멀리서 걸을 때만 팔다리를 나눔
      if (n === "w:hand" || n === "w:hand-up" || n === "w:ceil" || n === "w:crawl") EV.beast.set(n.slice(2), i); };
  /** 나머지 그림. init 뒤에 부르고, 다 올 때까지 game.js 가 첫 층의 빈 복도에서 기다림 */
  async function rest(who) {
    const had = new Set(imgs.map((x) => x[0])); await Promise.all([...new Map(need.filter((x) => !had.has(x[0])).concat(who.map((n) => ["w:" + n, `img/who/${n}.webp`]), who.filter(EV.vid.has).map((n) => ["v:" + n, `img/walk/${n}.webp?v=88`])).map((x) => [x[0], x])).values()].map(take));
    await Promise.all(EV.EASY.tense.card.pics.map(async (k) => { const i = await load(`img/near/${k}.webp` + V).catch(() => null); if (i) { imgs.push(["near:" + k, i]); up("near:" + k, i); } }));
  }
  async function init(canvas) {
    cv = canvas; gl = cv.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) throw new Error("webgl"); if (REF) gl.getExtension("OES_standard_derivatives");
    setup();
    tallNow = cv.clientHeight > cv.clientWidth; const now = need.filter(first);                      // 첫 문을 여는 데 필요한 것만: 이 방향의 복도 · 승강기. 사람은 rest 가 받음
    const pic = Promise.all(now.map(take)), wall = load("img/screen/shaft.webp" + V).catch(() => null);
    art = await again("img/closed.webp" + V); EV.door.wall = await wall; await pic;
    cv.addEventListener("webglcontextlost", (e) => e.preventDefault());
    cv.addEventListener("webglcontextrestored", () => { setup(); imgs.forEach(([n, i]) => up(n, i)); for (const p in got) { got[p].on = false; got[p].n = 0; } hang(true); size(); });   // 휴대폰이 뒤로 갔다 오면 그림을 다시 올림
    size(); addEventListener("resize", size);
  }
  function setup() {
    tex = {}; pHall = prog(VS, FS_HALL); pTex = prog(VS, FS_TEX); pFig = prog(VS_FIG, FS_FIG); pMesh = prog(VS_MESH, FS_MESH); vbo = gl.createBuffer(); pShard = prog(VS_SHARD, FS_SHARD); pBlob = prog(VS, FS_BLOB); pSide = prog(VS_SIDE, FS_SIDE); pDot = prog(VS, FS_DOT); fbo = gl.createFramebuffer(); fboTex = zbuf = null;
    quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const g = [], nx = 20, ny = 48;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = i / nx, b = j / ny, c = (i + 1) / nx, d = (j + 1) / ny; g.push(a, b, c, b, a, d, a, d, c, b, c, d); }
    grid = gl.createBuffer(); grid.n = g.length / 2; gl.bindBuffer(gl.ARRAY_BUFFER, grid); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  /** 문이 화면에 꼭 차게: 세로는 폭에, 가로는 높이에 맞춤. 아래는 단추 자리(--pad) */
  function size() {
    W = cv.clientWidth; H = cv.clientHeight; PR = Math.min(2, devicePixelRatio || 1);
    const n = Math.max(1, Math.round(Math.min(W, H) * PR / ROWS));          // 점 하나 = 기기 화소 n 개(정수라 고르게 보임)
    cv.width = Math.round(W * PR / n); cv.height = Math.round(H * PR / n);
    if (fboTex) gl.deleteTexture(fboTex); fboTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, fboTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cv.width * SS, cv.height * SS, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, fboTex, 0);
    if (zbuf) gl.deleteRenderbuffer(zbuf); zbuf = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, zbuf); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, cv.width * SS, cv.height * SS); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, zbuf);          // 앞뒤를 가리는 칸: 쥐떼 · 바퀴벌레떼(js/swarm.js)만 씀
    wide = true; const tall = tallNow = H > W, safe = getComputedStyle(document.body), top = parseFloat(safe.paddingTop) || 0, pad = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--pad")) || 130) + (parseFloat(safe.paddingBottom) || 0);
    /* 가로: 복도는 문 너비에 맞춰 가로로만 늘림(KX). TOP 은 화면 위 끝의 높이(m) — 낮출수록 사람이 크게 보임 */
    let L; if (wide) { L = tall ? EV.cab.tall(art, W, H, top, parseFloat(safe.paddingBottom) || 0, cv.height, cv.width) : EV.cab.build(art, W, H, parseFloat(safe.paddingLeft) || 0, parseFloat(safe.paddingRight) || 0, st.plain, cv.height, cv.width); EV.button.frames(L.btn, tall ? 8 / 3 : 720 / cv.height).forEach((c, i) => up("wbtn" + i, c)); lay = L; dot = H / cv.height; sign(); worn = -1; soil(st.wear || 0) || (up("wcab", L.cab), up("wdoor", L.door)); TOP = L.top; S = (L.b - (L.t || 0)) / TOP; CY = L.b; CX = (L.l + L.r) / 2; KX = (L.r - L.l) / DW / S; EV.door.WIN = tall ? EV.door.glass(TOP, DW / 2) : null; }
    else { S = Math.min(W / 1.44, (H - pad - top) / 2.62); CY = H - pad - Math.max(0, (H - pad - top - S * 2.62) * .5); CX = W / 2; KX = 1; }
    near = S * PR > 420; props(); if (wide && EV.marks) { EV.marks.fit(L.door, dw, Math.round(TOP * S / dot)); if (EV.glass) EV.glass.fit(EV.marks.door(L.door), CX - dw * dot / 2, CY - TOP * S, dot, EV.marks.pane, cv); }
    const b = document.documentElement.style, z = (v) => CY - v * S;
    b.setProperty("--sign-x", (wide ? L.sign[0] : CX) + "px"); b.setProperty("--sign-y", (wide ? L.sign[1] : Math.max(top + 24, z(DH + .265))) + "px");
    { const r = devicePixelRatio || 1, p = H / cv.height, q = Math.floor(p * r + (W >= 428 ? .5 : .15)) / r; b.setProperty("--fd", (q >= 1.15 ? q : p) + "px"); }     // 글자 점: 기기 점에 맞춤(폭이 넉넉한 폰은 올림). 너무 작아지면 그대로
    b.setProperty("--door-l", CX - DW * KX / 2 * S + "px"); b.setProperty("--door-w", DW * KX * S + "px"); if (wide) ["x", "y", "w", "h"].forEach((n, i) => b.setProperty("--close-" + n, L.close[i] + "px")); b.setProperty("--count-x", L.count[0] + "px"); b.setProperty("--count-y", L.count[1] + "px"); b.setProperty("--dx", L.dx + "px"); b.setProperty("--count-w", L.cw); const mo = L.mon || [0, 0, 0, 0]; b.setProperty("--mon-x", mo[0] * L.u + "px"); b.setProperty("--mon-y", mo[1] * L.u + "px"); b.setProperty("--mon-w", mo[2]); b.setProperty("--mon-h", mo[3]); b.setProperty("--pause-x", L.pause[0] + "px"); b.setProperty("--pause-y", L.pause[1] + "px"); b.setProperty("--u", (L ? L.u : H / 720) + "px"); b.setProperty("--floor-b", H - CY + "px"); b.setProperty("--dot", H / cv.height + "px"); b.setProperty("--floor-y", z(0) + "px");
  }
  /** 승강기의 낡음을 lv 단계로 바꿔 올림(js/rust.js). 가로 화면이면 하지 않음 */
  let worn = -1;
  function soil(lv) { if (!lay || !lay.wear) return false; if (lv !== worn) { worn = lv; up("wcab", lay.wear.cab(lv)); up("wdoor", lay.wear.door(lv)); } return true; }
  /** 층마다의 문틀 · 층 사이 벽 · 문틈 빛(js/door.js). 화면 크기가 바뀔 때만 다시 그림 */
  function props() {
    const fh = Math.round((H - CY) / dot), w = Math.round(DW * KX * S / dot), h = Math.round(TOP * S / dot), n = Math.round(EV.door.GAP * S / dot), k = w + "," + h + "," + n + "," + fh; if (k === props.k && tex.gsill) return; props.k = k; dw = w;
    const G = EV.door.gate(w, h), L = EV.door.glow(); up("gsill", G.sill); up("ghead", G.head); up("gside", G.side); up("shaft0", EV.door.shaft(w, n, 0)); up("shaft1", EV.door.shaft(w, n, 1)); up("edge", L.edge); up("leak", L.leak); up("dusk", L.dusk); up("dust", L.dust); const F = EV.door.cast(w / 2, Math.max(8, Math.round((H - CY) / dot)), S / dot); up("flight", F.light); up("fshade", F.shade);
  }
  // 문 평면의 사각형(m) → 화면
  const rect = (x0, z0, x1, z1, k = 1) => { const c = (x, z) => [((CX + (x * k + (st.eye || 0) * (1 - k) + st.sx) * S) / W) * 2 - 1, 1 - ((CY - ((z - EH + UP) * k + EH + st.sy) * S) / H) * 2]; const a = c(x0, z0), b = c(x1, z1); return [a[0], a[1], b[0], b[1]]; };
  const use = (p, buf) => { gl.useProgram(p.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); };
  const bind = (n, i = 0) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[n]); };

  /** 깊이 y 에 있는 것이 받는 빛 */
  function lit(y) {
    let v = 0; for (let i = 0; i < 5; i++) { const d = (y - LY[i]) / 1.25; v += st.light[i] / (1 + d * d); }
    if (st.gloom && y < 5) { const q = Math.min(1, (5 - y) / 2); v += st.cab * .5 * st.gloom * q * q * (3 - 2 * q); }          // 어두운 복도에서는 승강기 불빛이 다가온 사람을 비춤
    const g = st.light[5] * Math.max(0, 1 - Math.abs(y - 16) / 9) * .16;
    if (y < 1.2) v += st.cab * .5 * Math.min(1, (1.2 - y) / 1.2);                       // 문 앞에서는 엘리베이터 불빛
    return [v * st.tint[0] + .012, v * st.tint[1] + .012 + g, v * st.tint[2] + .014 + g * .3];
  }
  /** 걸어오는 동안 드러나는 정도(0 검은 윤곽 ~ 1 다 보임). 보통 7.3m 부터 4.8m 까지 — 다 드러난 뒤 문턱까지 3.2초가 남음. 실루엣 층은 더 가까이 와야 보임. 옆문은 game.js 가 f.rv 로 정함 */
  const SHOW = [7.3, 4.8], SHOWD = [5.5, 3.9], NEAR = [6, 4.2], reveal = (f) => { if (f.rv != null) return f.rv; if (!st.shade && !f.sil) return 1; const [a, b] = EV.EASY.L.show && st.gloom ? EV.EASY.L.show : st.gloom ? NEAR : f.sil ? SHOWD : SHOW, u = f.ceil ? 1.7 : EV.feign && /^(mover|feign)$/.test(f.rig) && !f.sil ? EV.feign.UP : 0, q = Math.min(1, Math.max(0, (a + u - f.y) / (a - b))); return q * q * (3 - 2 * q); };
  /** 가로질러 지나가는 윤곽. 옆문 안쪽에 있는 몸은 벽에 가려 잘라 냄 */
  function passer(f) {
    const cz = st.fx ? st.cz || 0 : 0, k = E / (E + f.y - cz), X = f.x * KX, h = f.h, w = h * .667 / .96, lim = WALL * KX * (E + f.y - cz) / (E + f.y - SIDE.h - cz), a = Math.max(X - w / 2, -lim), b = Math.min(X + w / 2, lim); if (b - a < .01) return;
    up("cross", EV.cross(f.ph, f.look || 0)); const u = (x) => f.dir > 0 ? (x - X) / w + .5 : .5 - (x - X) / w; use(pTex, quad); bind("cross"); gl.uniform1i(pTex.u.a0, 0);
    for (const [z0, z1, v] of [[.02, -h * .9, .5], [-.02, h / .96, 1]]) { if (z1 < 0 && !art4[3]) continue;          // 마른 바닥(객석 · 눈)에는 비치지 않음
      gl.uniform4fv(pTex.u.r, rect(a, z0, b, z1, k)); gl.uniform4f(pTex.u.uv, u(a), 1, u(b), 0); gl.uniform4f(pTex.u.k, .008, .011, .013, v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    if (f.look > .55 && EV.cross.eye) { use(pBlob, quad); for (const e of EV.cross.eye) { const ex = X + (f.dir > 0 ? 1 : -1) * (e[0] / 256 - .5) * w, ez = (1 - e[1] / 384) * h / .96, q = Math.min(1, (f.look - .55) * 3) * (st.light[2] > .1 ? 1 : .35); gl.uniform4fv(pBlob.u.r, rect(ex - .017, ez - .012, ex + .017, ez + .012, k)); gl.uniform4f(pBlob.u.k, .5, .5, .44, .8 * q); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }          // 이쪽을 보는 눈에 비친 빛
  }
  /** 네 발로 짚은 몸이 떠 보이지 않게: 몸 밑의 넓은 그늘과, 두 손 · 두 발 밑의 짙은 그늘 */
  function grounded(f) { const X = f.x * KX, w = (f.leap || 0), q = (dx, dy, a, b, o) => { const k = E / (E + Math.max(-.6, f.y + dy)); gl.uniform4fv(pBlob.u.r, rect(X + dx - a, -b, X + dx + a, b * .8, k)); gl.uniform4f(pBlob.u.k, 0, 0, 0, o * (1 - .6 * w)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }; use(pBlob, quad); q(0, .22, .62, .1, .8); q(0, .22, .4, .06, .7); q(-.34, 0, .19, .04, .9); q(.3, .1, .18, .035, .85); q(-.12, .3, .14, .03, .8); q(.13, .3, .14, .03, .8); }
  /** 옆에서 나온 머리(js/hair.js). far 는 복도 끝 벽과 창문까지 함께 그림: 창 안쪽에만 윤곽이 비침 */
  function hanger(f) {
    const T = EV.EASY.tense.hair, k = E / (E + f.y - (st.fx ? st.cz || 0 : 0)), L = lit(f.y), v = Math.min(1, Math.pow((L[0] + L[1] + L[2]) / 3 / .3, .5)), hw = DW * KX / 2;
    const pic = (n, x0, z0, x1, z1, u0, u1, v0, v1, c, a = 1) => { use(pTex, quad); bind(n); gl.uniform1i(pTex.u.a0, 0); gl.uniform4fv(pTex.u.r, rect(x0, z0, x1, z1, k)); gl.uniform4f(pTex.u.uv, u0, v1, u1, v0); gl.uniform4f(pTex.u.k, c, c, c, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }, px = dot / S / k;
    if (f.win) { const w = T.pane[0] / 2, z0 = T.pane[1], z1 = T.pane[2]; if (!tex.hwall) { const m = (W, H, d) => { const c = document.createElement("canvas"); c.width = W; c.height = H; d(c.getContext("2d")); return c; }; up("hwall", m(96, 96, (g) => { const im = g.createImageData(96, 96); for (let i = 0; i < 9216; i++) { const x = Math.abs(i % 96 - 47.5) / 48, y = Math.abs((i / 96 | 0) - 47.5) / 48, e = Math.max(0, Math.min(1, (1 - Math.hypot(Math.max(0, x - .35) / .65, Math.max(0, y - .35) / .65)) * 1.5)); im.data.set([7, 9, 8, 255 * e * e * (3 - 2 * e)], i * 4); } g.putImageData(im, 0, 0); })); up("hbar", m(1, 1, (g) => { g.fillStyle = "#141816"; g.fillRect(0, 0, 1, 1); }));
        up("hpane", m(128, 128, (g) => { const q = g.createRadialGradient(64, 40, 6, 64, 60, 92); q.addColorStop(0, "#7d8a83"); q.addColorStop(.6, "#4d5853"); q.addColorStop(1, "#262d2a"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.strokeStyle = "rgba(20,24,22,.5)"; g.lineWidth = 1.2; let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 16; i++) { let x = R() * 128; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y < 128; y += 16) g.lineTo(x += R() * 4 - 2, y + 16); g.stroke(); } })); }
      const far = T.pane[0] * 1.35, c = .35 + .65 * v; pic("hwall", -far, z0 - 1.1, far, z1 + 1, 0, 1, 0, 1, v); pic("hpane", -w, z0, w, z1, 0, 1, 0, 1, c);
      const B = 1.35; EV.hair.draw(f, st.t, { px: px / B, half: w / B, cut: w / B, pic: (n, x0, a, x1, b, u0, u1, v0, v1, q) => { x0 *= B; x1 *= B; a = (a - 1.62) * B + 1.64; b = (b - 1.62) * B + 1.64; if (b <= z0) return; if (a < z0) { v1 -= (v1 - v0) * (z0 - a) / (b - a); a = z0; } const l = -w; if (Math.min(x0, x1) < l) { const lo = x0 < x1, d = (l - x0) / (x1 - x0); if (Math.max(x0, x1) <= l) return; if (lo) { u0 += (u1 - u0) * d; x0 = l; } else { u1 = u0 + (u1 - u0) * d; x1 = l; } } pic(n, x0, a, x1, b, u0, u1, v0, v1, q * c); } }, T, st.calm);
      for (const [a, z, b, y] of [[-w - .07, z0 - .07, w + .07, z0], [-w - .07, z1, w + .07, z1 + .07], [-w - .07, z0, -w, z1], [w, z0, w + .07, z1], [-.47, z0, -.43, z1], [.43, z0, .47, z1]]) pic("hbar", a, z, b, y, 0, 1, 0, 1, v); return; }
    use(pBlob, quad); if (f.t0 != null && st.t >= f.t0 + T.dash * .6 && f.t1 == null) for (const [w, h, o] of [[.42, .11, .5], [.24, .06, .55]]) { gl.uniform4fv(pBlob.u.r, rect(-w, -h - .03, w, h - .03, k)); gl.uniform4f(pBlob.u.k, 0, 0, 0, o * v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }          // 바닥의 그늘
    EV.hair.draw(f, st.t, { px, half: hw / k, cut: hw / k + .2, pic: (n, x0, a, x1, b, u0, u1, v0, v1, q) => pic(n, x0, a, x1, b, u0, u1, v0, v1, q * v) }, T, st.calm);
  }
  function fig(f) {
    if (f.none) return;          // 불이 꺼진 사이 사라진 강아지 주인. 목줄과 손만 남음(js/turn.js)
    if (f.cross) return passer(f);
    const B = f.bang && EV.bang.layers(f, st.t, UP); if (B) { if (B.fig) man(f); for (const p of B.out) smack(p); return; } if (!f.shade) man(f);
  }
  /** 유리에 부딪힌 몸 · 손 한 장(js/bang.js). 층과 함께 올라감. z 는 손 그림의 아래 끝(팔은 그 아래로), claw 는 팔이 위로 */
  function smack(p) {
    const L = p.k * Math.min(1, st.cab) * (st.light[0] < .05 ? .8 : 1); if (p.x0 != null) return pic(p.n, p.x0, p.z0, p.x1, p.z1, p.flip ? 1 : 0, p.flip ? 0 : 1, L); const z0 = p.claw ? p.z : p.z + p.top - p.h; pic(p.n, p.x - p.w / 2, z0, p.x + p.w / 2, z0 + p.h, p.flip ? 1 : 0, p.flip ? 0 : 1, L);
  }
  function man(f) {
    if (f.hang) return hanger(f);
    if (EV.beast.has(f.who)) return beast(f); if (f.who === "sliver" && f.face) return figure(Object.assign({}, f, { who: "sliver-face", palms: null, neck: 0, lean: 0 }), { w: 330 / 640, c: .46, neck: 1.2 }, 1.05, -.62); figure(f, EV.RIG[f.tale && EV.RIG[f.who] ? f.who : f.rig || f.who], f.h, f.lift ? -f.lift : 0);          // lift 위로 들린 높이(m)
  }
  /** 목줄 끝의 손 · 천장의 이웃: 그때그때 움직여 그린 판을 그림으로 씀 */
  function beast(f) {
    if (f.who === "crawl") {                                             // 31 낮게 달려오는 주민(캐릭터팀 3). f.leap 0~1 이면 몸을 던지는 그림으로
      const s = Object.assign({}, f, { of: f, tilt: 0, lean: 0, neck: 0 }), B = EV.beast.M; if (f.rise != null) { s.who = "crawl-face"; return figure(s, { w: 462 / 540, c: .5, neck: 1.2 }, f.h * 540 / 640, -f.rise - f.h * 80 / 640); }          // 이미 진 뒤, 화면 아래에서 얼굴이 솟음(game.js surge). rise 들린 높이(m)
      if (f.y > -.05) grounded(f); if (f.leap > 0) { s.who = "crawl-reach"; return figure(s, { w: 434 / 640, c: .5, neck: 1.2 }, f.h * (1.25 + .25 * f.leap), (f.sink || 0) - .42 * Math.sin(Math.PI * Math.min(1, f.leap * .75))); }
      up("w:crawl", EV.beast.draw("crawl", f.h, Math.max(.1, f.y), { ph: f.ph || 0, amp: f.amp == null ? 1 : f.amp, t: st.t, tilt: f.tilt, coil: f.coil })); return figure(s, { w: B.r("crawl"), c: .5, neck: 1.2 }, f.h * B.hh, B.pad * f.h);
    }
    const M = EV.beast.M, up_ = f.over, go = f.amp || 0, out = f.done === "out"; if (out && !f.t0) f.t0 = st.t; const q = out ? Math.min(1, (st.t - f.t0) / .6) : 0;
    up("w:" + f.who, EV.beast.draw(f.who, f.h, Math.max(.1, f.y), up_ ? { ph: (9.5 - f.y) / BEAST.CEIL, amp: go, t: st.t, swing: Math.sin(st.t * 9) * go * .5, look: q * .3 } : { ph: f.beat || 0, amp: Math.min(1, f.step || 0), t: st.t, tap: f.step || f.flat ? 0 : 1, reach: f.reach || 0, flat: f.flat, up: f.up, wave: f.wave }));
    figure(f, { w: M.r(f.who), c: .5, neck: 1.2 }, f.h * M.hh, (up_ ? 1.02 * q : M.pad * f.h));
  }
  /** 복도 끝의 어둠에서 걸어 나옴. 갑자기 생기지 않게 다가온 만큼 짙어짐. 문이 열릴 때 이미 서 있던 사람(born 없음) · 옆문은 처음부터 다 보임 */
  const dawn = (f) => { if (f.mate) return f.mate.on && f.mate.y > 0 ? dawn(f.mate) : 1; if (f.tail) return f.tail.on && f.tail.y > 0 ? dawn(f.tail) : 1; if (!st.gloom || f.born == null || f.door || f.rv != null) return 1; const q = f.heavy ? Math.min(1, (f.pt || 0) / .8) : Math.min(1, Math.max(0, (EV.EASY.start + .1 - f.y) / 1.5)); return q * q * (3 - 2 * q); };
  /** 이쪽으로 길게 드리운 그림자(js/waver.js). 가까이 올수록 짧아져 머리까지 늘 보임 */
  function omen(f, X, a) {
    const W = EV.waver, i = W.key(f), n = "omen" + i, L = Math.min(W.T.long, f.y * .93), w = W.T.wide / 2, cz = st.fx ? st.cz || 0 : 0, J = 40, at = (e) => { const k = E / (E + f.y - L * e - cz); return rect(X - w, 0, X + w, 0, k); }; if (!tex[n]) up(n, W.image(i)); if (a < .02) return;
    use(pTex, quad); bind(n); gl.uniform1i(pTex.u.a0, 0);
    for (let j = 0; j < J; j++) { const e0 = j / J, e1 = (j + 1) / J; if (f.y - L * e1 < .02) break; const p = at(e0), q = at(e1), m = at((e0 + e1) / 2); gl.uniform4fv(pTex.u.r, [m[0], q[1], m[2], p[1]]); gl.uniform4f(pTex.u.uv, 0, 1 - e1, 1, 1 - e0); gl.uniform4f(pTex.u.k, 0, 0, 0, (.82 - .3 * e0) * a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  const FACED = { a: [-.3, .3, .8, .22], b: [0, 0, 0, 1] };          // 승강기 문에서 나온 빛: 늘 앞에서
  const EVEN = { a: [0, 0, 0, 1], b: [0, 0, 0, 1] };          // 역광은 그림에 이미 그려 둠(who/shade.webp)
  function figure(f, r, h, low) {
    if (!r) return;          // 그림이 아직 오지 않은 사람
    if (!f.wake && !f.ceil && !f.over && !f.peek) for (const [d, a] of EV.relief.smear(f, st.t)) figure(Object.assign({}, f, { y: f.y + d, wake: a, palms: null }), r, h, low);          // 뛰어올 때 번짐(js/relief.js)
    const y = Math.max(-1.62, f.y - (f.loom || 0)), k = E / (E + y - (st.fx ? st.cz || 0 : 0)), w = h * r.w;
    if (!tex["w:" + f.who]) return;
    const V = reveal(f), L = st.low ? [1, 1, .97].map((v) => v * V * (1 - (f.fade || 0)) * st.low.lit / (1 + Math.max(0, f.y) * .09)) : f.back && st.back ? [.98 * f.back * V, 1.04 * f.back * V, f.back * V] : lit(f.y).map((v, i) => v * (f.glow || 1.05) * (1 - (f.fade || 0)) * V * (1 - .6 * hazy(f.y)) + (1 - V) * (st.red ? [.0022, .0002, .0002] : [.006, .008, .01])[i] + hazy(f.y) * [.02, .032, .029][i]);
    const X = f.x * KX, top = EH + (2.6 - EH) * kyOf() - low - (f.drop || 0), box = f.over ? [X - w / 2, top - h, X + w / 2, top] : f.ceil ? [X - w / 2, 2.52, X + w / 2, 2.52 - h] : [X - w / 2, -low, X + w / 2, h - low];
    const M = !f.ceil && EV.body.has(f.who) && (EV.vid.use(f) ? EV.vid : EV.body).mesh(f, X, (d) => E / Math.max(.2, E + y - d - (st.fx ? st.cz || 0 : 0)));
    if (M && f.pet) f.grasp = M.hold; if (M) { gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, M.data, gl.DYNAMIC_DRAW); }
    const R = st.low ? FACED : f.back && st.back ? EVEN : EV.relief.light(f, X, f.y, st, LY), ash = tone(f), sil = REF ? 1 - V : 0;
    const dots = (u, n) => { let a = 0, b = 0; if (REF && f.who !== "rope" && M) { const i = src[n]; if (n[0] === "v") { b = Math.round(DOTS / .968) * 4; a = Math.round(i.width / 7 * b / i.height) * 7; } else { a = Math.round((n[0] === "b" ? i.width / 5 / i.height : r.w) * DOTS) * (n[0] === "b" ? 5 : 1); b = DOTS; } } gl.uniform2f(u.dn, a, b);
      { const i = src[n] || {}, v = n[0] === "v", q = .0042, hp = (v ? .968 / 4 : 1) * q, wp = i.width ? hp * i.height / i.width : hp; gl.uniform4f(u.fc, human(f), wp, hp, (r.sharp || r.neck || .85) - .012); } };          // 머리: 이웃 점까지의 거리(키의 .42%)와 목 높이
    const edge = (Q, y, h) => { const v = (Q.z - Q.s * y) / h; if (!Q.rise) return v; const t = Math.max(0, Math.min(1, (Q.rise[0] - y) / (Q.rise[0] - Q.rise[1]))); return Math.min(v, Q.neck + (1.3 - Q.neck) * t * t * (3 - 2 * t)); };          // rise: 목 높이에 머물던 빛이 문 가까이에서야 얼굴로 올라가는 구간(m)
    const dusk = (u) => { const Q = st.low; gl.uniform2f(u.lo, Q ? edge(Q, Math.max(0, f.y), h) : 0, Q ? Q.soft / h : 0); };          // 빛의 경계가 이 사람의 몸 어디에 오는지(발 0 ~ 머리 1)
    const one = (z0, z1, a, cut) => {
      if (M) {
        const u = pMesh.u, D = f.door, h0 = UP; UP = 0; const r0 = rect(0, 0, 1, 1); UP = h0; gl.useProgram(pMesh.p); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); const tn = M.tex || "b:" + f.who, pn = puffy(tn); bind(pn, 1); gl.uniform1i(u.a1, 1); gl.uniform4fv(u.la, R.a); gl.uniform4fv(u.lb, R.b); bind(tn);
        gl.uniform1i(u.a0, 0); gl.uniform4fv(u.r, r0); gl.uniform4f(u.zz, (z1 - z0) / h, z0, UP, 0); gl.uniform4f(u.k, L[0], L[1], L[2], a); gl.uniform4f(u.m, cut, Math.max(f.gray || 0, .3 * (st.grey || 0)), sil, ash); dots(u, tn); dusk(u);
        gl.uniform4f(u.gap, WALL * KX, D ? D.y - D.h : 0, D ? D.y + D.h : 0, D ? f.peek ? 2 : 1 : 0); gl.uniform4f(u.gap2, D ? D.s : 1, f.y, 1.5 + ((SIDE.top || 2.07) - 1.5) * kyOf(), f.room == null ? .03 : f.room); gl.drawArrays(gl.TRIANGLES, 0, M.n); gl.disableVertexAttribArray(1); return;
      }
      use(pFig, grid); bind("w:" + f.who); const u = pFig.u; gl.uniform4fv(u.la, R.a); gl.uniform4fv(u.lb, R.b); gl.uniform2f(u.nr, .024 / r.w, .024);
      gl.uniform1i(u.a0, 0); gl.uniform4fv(u.r, rect(box[0], z0, box[2], z1, k));
      gl.uniform4f(u.rig, r.c || .5, r.neck || .86, r.w, (f.turn == null ? 1 : f.turn) * EV.body.wide(f.yaw || 0)); gl.uniform4f(u.box, box[0], z0, box[2], z1);
      const D = f.door; gl.uniform4f(u.gap, WALL * KX, D ? D.y - D.h : 0, D ? D.y + D.h : 0, D ? f.peek ? 2 : 1 : 0); gl.uniform4f(u.gap2, D ? D.s : 1, f.y, 1.5 + ((SIDE.top || 2.07) - 1.5) * kyOf(), f.room == null ? .03 : f.room);
      gl.uniform4f(u.walk, Math.sin(f.ph || 0), Math.cos(f.ph || 0), low || f.over ? 0 : f.step == null ? 1 : f.step, 0);
      gl.uniform4f(u.bend, f.neck || 0, f.tilt || 0, f.lean || 0, 0);
      gl.uniform4f(u.k, L[0], L[1], L[2], a); gl.uniform4f(u.m, cut, Math.max(f.gray || 0, .3 * (st.grey || 0)), sil, ash); dots(u, "w:" + f.who); dusk(u); gl.drawArrays(gl.TRIANGLES, 0, grid.n);
    };
    if (f.back && st.back && f.rv) haze(f, X);
    if (!f.ceil && !f.wake && !f.ghost && !f.peek && !f.plain && f.y > -.1) { const sd = f.door ? Math.max(0, Math.min(1, (WALL * KX - Math.abs(X)) / .35)) : 1;          // 문턱을 넘어오는 만큼 그림자가 생김
      if (art4[3]) one(-.01 + low, -(h - low) * .96, (REF ? .3 : .5) * dawn(f), REF ? .42 : .55);                                                      // 바닥에 비침(눈 · 카펫처럼 마른 곳은 없음)
      if (st.fx) for (let i = 0; i < 5; i++) { const d = f.y - LY[i], a = sd * st.light[i] * 1.05 / (1 + (d / 1.9) ** 2); if (a < .06) continue; const y1 = Math.max(-.6, f.y + Math.max(-3.2, Math.min(3.2, d * 1.7))), k1 = E / (E + y1 - (st.cz || 0)), z = (n) => EH - EH * n, a0 = rect(X - .36, 0, X + .36, 0, k), a1 = rect(X - .5, 0, X + .5, 0, k1), lo = Math.min(a0[1], a1[1]), hi = Math.max(a0[1], a1[1]), n = 7;
          for (let j = 0; j < n; j++) { const e0 = j / n, e1 = (j + 1.6) / n, m = (p, q, t) => p + (q - p) * t; const L0 = m(a0[0], a1[0], e0), R0 = m(a0[2], a1[2], e0), y0 = m(a0[1], a1[1], e0), y2 = m(a0[1], a1[1], Math.min(1, e1)); use(pBlob, quad); gl.uniform4fv(pBlob.u.r, [L0, Math.min(y0, y2) - .012, R0, Math.max(y0, y2) + .012]); gl.uniform4f(pBlob.u.k, 0, 0, 0, a * (1 - e0 * .6)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
      const wd = f.broad || 1, q = rect(X - .34 * wd, -.06, X + .34 * wd, wd > 1 ? .12 : .05, k), q2 = rect(X - .2 * wd, -.035, X + .2 * wd, wd > 1 ? .08 : .025, k);          // broad 바닥에 넓게 선 몸(호랑이) use(pBlob, quad); gl.uniform4fv(pBlob.u.r, q); gl.uniform4f(pBlob.u.k, 0, 0, 0, .8 * sd * dawn(f)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.uniform4fv(pBlob.u.r, q2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (f.lie && f.lie.how === "shadow" && !f.wake && f.y > .15) omen(f, X, V * dawn(f));
    if (y <= -.1 && !f.ceil) { use(pBlob, quad); gl.uniform4fv(pBlob.u.r, rect(X - .32, -.05, X + .32, .05, k)); gl.uniform4f(pBlob.u.k, 0, 0, 0, .7 * (1 - (f.clear || 0))); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    one(box[1], box[3], (f.wake || 1) * (1 - (f.clear || 0)) * dawn(f), 0);
    if (f.palms && f.rig !== "carry" && M && tex["hand:" + (f.hand || f.rig)]) f.palms.forEach((p, s) => {          // 팔 끝에 이어진 손바닥. 엄지가 안쪽. 유리에 닿아 있으면 문짝이 밀릴 때 같이 밀림(js/touch.js 의 자국과 같은 자리)
      if (p.hide || !p.w) return; const q = E / (E + y - p.f - (st.fx ? st.cz || 0 : 0)), cx = X + p.x, cz = p.z - .012 + p.h / 2, c = Math.cos(p.rot || 0), n = Math.sin(p.rot || 0), sd = cx < 0 ? 0 : 1, hw = DW * KX / 2, P = p.on && st.push ? st.push[sd] * dot / S : 0, G = p.pale ? [.8, .93, .92] : [1, 1, 1], V = [];
      for (const [a, b] of [[-.5, -.5], [.5, -.5], [-.5, .5], [-.5, .5], [.5, -.5], [.5, .5]]) { const w = a * p.w, h = b * p.h; let x = cx + w * c + h * n, z = cz + h * c - w * n; if (P) { const e = Math.abs(x) / hw; x = (sd ? 1 : -1) * (Math.max(0, P) * .5 + e * (hw + P * 1.6 - Math.max(0, P) * .5)); z = -P + z / TOP * (TOP + 2 * P); } V.push(x, z, s ? a + .5 : .5 - a, .5 - b, q, p.k, .7, 0); }
      const u = pMesh.u, h0 = UP; UP = 0; const r0 = rect(0, 0, 1, 1); UP = h0; gl.useProgram(pMesh.p); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16); bind("hand:" + (f.hand || f.rig));
      gl.uniform1i(u.a0, 0); gl.uniform4fv(u.r, r0); gl.uniform4f(u.zz, 1, 0, UP, 0); gl.uniform4f(u.k, L[0] * G[0], L[1] * G[1], L[2] * G[2], (1 - (f.clear || 0)) * dawn(f)); gl.uniform4f(u.m, 0, f.gray || 0, 0, REF ? 1 : 0); gl.uniform2f(u.dn, 0, 0); gl.uniform4f(u.gap, WALL * KX, 0, 0, 0); gl.uniform4f(u.gap2, 1, f.y, 9, .03); gl.drawArrays(gl.TRIANGLES, 0, 6); gl.disableVertexAttribArray(1);
    });
  }
  const kyOf = () => wide ? (TOP + .05 - EH) / (DH + M - EH) : 1;
  /** 옆문. d = {s: 1 오른쪽 · -1 왼쪽, y: 문 가운데 깊이, h: 반 너비, a: 열린 각도(라디안)}. 우리 쪽 모서리가 경첩이고 방 안쪽으로 열림(손잡이는 먼 쪽) — 문짝이 복도로 나오지 않아 사람과 겹치지 않음 */
  function plate(d, part) {
    use(pSide, quad); const u = pSide.u, X = WALL * KX, n = d.y - d.h, h = d.y + d.h, L = lit(d.y), top = SIDE.top || 2.07, e = part || d.a < .03 ? 0 : .13; for (let i = 0; i < 6; i++) { bind(HN + i, i); gl.uniform1i(u["a" + i], i); }
    gl.uniform1fv(u.l, st.light); gl.uniform1f(u.gr, st.grey || 0); gl.uniform4fv(u.art, art4); gl.uniform3fv(u.tint, st.tint); gl.uniform4f(u.geo, DW + 2 * M, DH + 2 * M, (DH + M - EH) / (DH + 2 * M), 0); gl.uniform1f(u.ky, kyOf()); gl.uniform1f(u.up, UP);
    gl.uniform4f(u.room, X, n, h, EH + (top - EH) * kyOf()); gl.uniform4f(u.leaf, Math.min(1.5, d.a), d.h * 2, part, 0); gl.uniform3f(u.lamp, L[0] * .05, L[1] * .056, L[2] * .05);
    gl.uniform4f(u.scr, d.s * WALL, 0, 0, 0); gl.uniform4f(u.vp, (CX + st.sx * S) / W * 2 - 1, 1 - (CY - (EH + st.sy) * S) / H * 2, S / W * 2, S / H * 2); gl.uniform4f(u.ab, d.s * X, n, d.s * X, h + e);
    for (const [a, b] of [[0, EH], [EH, top]]) { gl.uniform4f(u.zr, a, b, n, h + e); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  /** 열린 문으로 복도 바닥에 번진 빛 */
  function spill(d) {
    const s = d.s, X = s * WALL * KX, a = Math.min(1, d.a / 1.1) * .2, k0 = E / (E + d.y - d.h - .3), k1 = E / (E + d.y + d.h), q0 = rect(X - s * .85 * KX, 0, X, 0, k0), q1 = rect(X - s * .4 * KX, 0, X, 0, k1), x0 = Math.min(q0[0], q1[0], q0[2], q1[2]), x1 = Math.max(q0[0], q1[0], q0[2], q1[2]);
    use(pBlob, quad); gl.uniform4fv(pBlob.u.r, [x0 - .02, q0[1] - .03, x1 + .02, q1[1] + .02]); gl.uniform4f(pBlob.u.k, .62, .46, .17, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /** 문은 벽 너머에만 있으므로 늘 먼저 그림: 바닥 빛 → 방 → 문짝 뒤에 있는 사람(문틈) → 문짝. 그다음 복도의 사람을 먼 것부터. 문틀 안에 있는 몸은 셰이더가 벽에서 잘라 냄 */
  /** 목줄 끝에 있는 것(강아지 · 손). 주민보다 조금 앞에서 감 */
  function pet(f) {
    const dog = f.pet === "dog", s = f.x > 0 ? -1 : 1, ph = (f.ph || 0) * (dog ? 1.7 : 2.6), hurry = dog ? 0 : .16 * Math.sin((f.ph || 0) * 2.1), stop = f.done === "out" || ((st.closing || st.door < .9) && f.y > -.05), run = f.amp == null ? 1 : Math.min(1, f.amp);
    /* 손은 문 앞에서 먼저 달려와 납작 엎드렸다가 일어서 손바닥을 보임. 주민이 다 오면 도로 엎드려 앞장서 들어옴 */
    const ss = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }, near = !dog && !f.path && !f.sil; let y = f.y - .6 * Math.cos(f.yaw || 0) - hurry * (near ? Math.min(1, Math.max(0, f.y - 2)) : 1), flat = 0, up = null, wave = 0;
    const sly = !dog && f.wear;          /* 강아지 주인인 척: 목줄 끝이 바닥에 납작 붙어 기어 옴 → 사람이 사라져도 같은 빠르기로 계속 옴 → 손가락을 딛고 일어나 문턱을 넘음(js/turn.js) */
    if (sly) { const t = f.none ? f.rush ? 9 : f.turned : 0; y = f.y - .6 * (1 - ss((t - .3) / 1)); flat = 1 - ss((t - .7) / .5); }
    else if (near && !f.done && !f.rush) { y -= .9 * ss((4 - f.y) / 1.7); if (f.y > .6 && y < .72) y = .72; if (f.y <= .6) y = .72 - (.6 - f.y) * 1.6; const e = Math.max(0, Math.min(1, (f.y - .35) / .25)); if (y <= .73 && f.y > .35) { if (f.palm == null) f.palm = st.t; const t = st.t - f.palm; flat = ss(t / .18) * Math.min(1, e * 2); if (t > .18) { up = (1 - Math.exp(-(t - .18) * 9) * Math.cos((t - .18) * 13)) * ss(e); wave = ss((t - .5) / .6); if (e < .25) up = null; } } }
    return { flat, up, wave, who: f.pet, rig: f.pet, h: dog ? .56 : .44, door: f.door, yaw: f.yaw, x: f.x + s * ((dog ? .4 : .3) + (dog ? .03 : .06) * Math.sin(ph * 1.3)) * Math.cos(f.yaw || 0) + Math.sin(f.yaw || 0) * .6 / KX, y: Math.max(stop ? .1 : -.95, y), ph: ph * Math.PI * 2, step: f.hold || (stop && f.done) || (!sly && flat) || up != null ? 0 : run * (dog ? 1.1 : 1), rv: reveal(f), clear: f.clear, fade: f.fade, beat: (9.5 - y) / .36, reach: stop && f.y < 1.2 ? 1 : 0, own: f, side: s };
  }
  /** 목줄: 그 순간 그려진 손(f.grasp, js/vid.js · js/body.js 가 잰 자리)에서 목걸이의 고리(손목 띠)까지 늘어지는 줄. 강아지는 줄이 머리 옆을 지나 목걸이로(강아지보다 앞), 손 괴물은 손목 띠로(손보다 뒤) */
  function leash(p) {
    const f = p.own, N = f.none, G = N ? [p.x * KX + p.side * .22, .02, f.y - p.y - 2.4] : f.grasp && f.grasp[p.side > 0 ? 1 : 0]; if (!G || !G.length) return;          /* N 사람이 없으면 줄이 뒤쪽 바닥의 어둠으로 이어짐 */
    const dog = p.who === "dog", V = p.rv, a = [G[0], f.y - G[2] - .03, G[1]], u = Math.max(dot / S * .62, .005);
    const b = dog ? [(p.x - p.side * p.h * .19) * KX, p.y - .02, p.h * .585] : [p.x * KX, p.y + .04, p.h * (p.up != null ? .22 * (.38 + .62 * p.up) : .74 * (1 - .62 * (p.flat || 0)))], sway = .012 * Math.sin((f.ph || 0) * Math.PI * 4);
    if (!tex.leash) { const c = document.createElement("canvas"); c.width = c.height = 1; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 1, 1); put("leash", c); } use(pTex, quad); bind("leash"); gl.uniform1i(pTex.u.a0, 0); gl.uniform4f(pTex.u.uv, 0, 1, 1, 0);
    const bit = (x, y, z, w, h, c) => { y = Math.max(-1.6, y); if (f.door && Math.abs(x) > WALL * KX) return; const k = E / (E + y - (st.fx ? st.cz || 0 : 0)), q = Math.sqrt(Math.min(1, lit(y)[0] * 1.2)) * V * (1 - (f.fade || 0)); gl.uniform4fv(pTex.u.r, rect(x - w, z - h, x + w, z + h, k)); gl.uniform4f(pTex.u.k, c[0] * q, c[1] * q, c[2] * q, 1 - (f.clear || 0)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }, RED = [.36, .1, .085], kk = (y) => (E + Math.max(-1.6, y)) / E;
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) * S / dot * (E / (E + Math.max(-1.3, b[1]))) / .8) + 12; for (let i = 0; i <= n; i++) { const e = i / n, s = 4 * e * (1 - e), y = a[1] + (b[1] - a[1]) * e, w = u * kk(y); bit(a[0] + (b[0] - a[0]) * e - (dog ? p.side * (.05 * s * (1 - .4 * e) - sway * s) : 0), y, Math.max(.012, a[2] + (b[2] - a[2]) * e - (dog ? .075 : .125) * s), w, w * 1.2, RED); }
    if (N) return;
    /* 줄을 감아쥔 주먹: 손 그림이 옷과 색이 비슷해 안 보이므로 그 자리에 덧그림(점 9 x 10, 손가락 넷과 엄지) */
    if (!tex.fist) { const c = document.createElement("canvas"); c.width = 9; c.height = 10; const g = c.getContext("2d"), P = { o: "#1d1512", a: "#8d877b", b: "#6e685e", c: "#48443c", r: "#6a2019" }; ["..ooooo..", ".oaaaabo.", "oaaaaabbo", "oaaabbbco", "occcccoco", "oaababoco", "oaabaobco", "obcbcobco", ".ocrrcoo.", "..orro..."].forEach((l, y) => [...l].forEach((k, x) => { if (P[k]) { g.fillStyle = P[k]; g.fillRect(x, y, 1, 1); } })); put("fist", c); }
    { const h = f.h * .031, y = a[1] - .01, k = E / (E + Math.max(-1.6, y) - (st.fx ? st.cz || 0 : 0)), q = Math.min(1, Math.sqrt(lit(y)[0] * 1.2)) * .82 * V * (1 - (f.fade || 0)); if (!f.door || Math.abs(a[0]) < WALL * KX) { bind("fist"); gl.uniform4f(pTex.u.uv, p.side > 0 ? 0 : 1, 1, p.side > 0 ? 1 : 0, 0); gl.uniform4fv(pTex.u.r, rect(a[0] - h * .9, a[2] - h * .85, a[0] + h * .9, a[2] + h * 1.15, k)); gl.uniform4f(pTex.u.k, q, q * .97, q * .95, 1 - (f.clear || 0)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); bind("leash"); gl.uniform4f(pTex.u.uv, 0, 1, 1, 0); } }
    if (dog) bit(b[0], b[1] - .005, b[2], u * kk(b[1]), u * kk(b[1]), [.3, .3, .28]);          // 목걸이의 쇠고리
  }
  const both = (L) => L.some((f) => f.pet) ? L.flatMap((f) => (f.pet && !(f.none && (EV.finger.held || st.door <= 0)) ? [f, pet(f)] : [f])).sort((a, b) => b.y - a.y) : L, body = (f) => { const L = f.own && !f.own.palms, d = f.who === "dog"; if (L && !d) leash(f); fig(f); if (L && d) leash(f); };
  /** 천장에서 떨어지는 부스러기와 바닥에 짙어지는 그림자(튀어나오기 전의 단서). c = {t 시작, x, y, off 그친 때} */
  function crumbs(c) {
    const t = st.t - c.t, k = E / (E + c.y), gone = c.off == null ? 0 : Math.min(1, (st.t - c.off) / .5), top = EH + (2.5 - EH) * kyOf(); if (gone >= 1 || t < 0) { st.crumb = null; return; } use(pBlob, quad);
    gl.uniform4fv(pBlob.u.r, rect(c.x * KX - .5, -.1, c.x * KX + .5, .1, k)); gl.uniform4f(pBlob.u.k, 0, 0, 0, .8 * Math.min(1, t / .7) * (1 - gone)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    for (let i = 0; i < 26; i++) { const a = t - i * .045 - (i % 3) * .06, r = Math.sin(i * 91.7) * .5, z = top - 3.2 * a * a - .25 * a; if (a < 0 || z < 0) continue; const X = (c.x + r * .5) * KX, u = i % 4 ? .009 : .02; gl.uniform4fv(pBlob.u.r, rect(X - u, z - u * 1.8, X + u, z + u * 1.8, k)); gl.uniform4f(pBlob.u.k, .5, .5, .46, .95); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  function depth(list) {
    const ds = (st.doors || []).filter((d) => d.a > .002).sort((a, b) => b.y - a.y), F = list.filter((f) => !f.door || f.exit || f.peek).sort((a, b) => b.y - a.y);
    ds.forEach(spill); for (const d of ds) { plate(d, 0); F.filter((f) => f.peek && f.door === d).forEach(fig); plate(d, 1); }
    if (st.crumb) crumbs(st.crumb); if (st.burst && !st.tier && st.burst.hall === st.hall) EV.burst.draw(st.t, kit()); const R = both(F.filter((f) => !f.peek)).filter((f) => f.y > 0); if (BOX && (ds.length || FRONT && R.some((f) => f.cross))) { R.filter((f) => f.y >= BOX[4]).forEach(body); boxes(); R.filter((f) => f.y < BOX[4]).forEach(body); } else R.forEach(body);          // 문 앞에 놓인 상자는 문보다 앞
  }
  /** 이 복도 그림에서 가까운 등 둘이 달린 깊이(m). 등마다 한 장인 그림에서 가장 밝은 줄을 찾음 */
  function lampsAt() {
    if (lampsAt.k === HN) return lampsAt.v; const v = [0, 1].map((i) => { const o = Object.values(got).find((o) => o.im && o.im.some((a) => a[0] === HN + i)), m = o ? o.im.find((a) => a[0] === HN + i)[1] : img(HN + i); if (!m) return LY[i]; const c = document.createElement("canvas"); c.width = 1; c.height = 270; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(m, m.width * .46, 0, m.width * .08, m.height, 0, 0, 1, 270); const d = g.getImageData(0, 0, 1, 112).data; let b = 0, w = 0, sum = 0; for (let y = 0; y < 111; y++) b = Math.max(b, d[y * 4 + 1]); for (let y = 0; y < 111; y++) if (d[y * 4 + 1] > b * .85) { sum += y + .5; w++; }
      const p = 1 - (.42 - sum / w / 270) / art4[2], k = (1 - p) * .3144 * (DH + 2 * M) / (2.6 - EH); return Math.max(.3, 1.9 / k - 1.9); }); lampsAt.k = HN; return lampsAt.v = v;
  }
  /** 뚫린 천장 · 바닥(js/breach.js). 구멍 속 → 뒤쪽 조각 → 뚫고 나온 사람(man 이 있으면) → 앞쪽 조각 → 먼지 */
  function breach() {
    const b = st.breach, A = EV.breach, C = (2.6 - EH) * kyOf(), X = WALL * KX; if (!b.B) b.B = A.make(b.kind, C, b.seed); const B = b.B, u = st.t - b.t; if (u < 0) return; const R = B.last; if (!R) return;
    const light = (y) => { const L = lit(y); return Math.min(1.1, (R.gap ? .008 : .04) + (L[0] + L[1] + L[2]) / 3 * .9); }, V = A.mesh(B, E, light);
    const tris = (a) => { if (!a.length) return; const p = pShard, u = p.u; gl.useProgram(p.p); for (let i = 0; i < 6; i++) { bind(HN + i, i); gl.uniform1i(u["a" + i], i); } gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
      gl.uniform1fv(u.l, st.light); gl.uniform1f(u.gr, (st.grey || 0) * HUE); gl.uniform4fv(u.art, art4); gl.uniform3fv(u.tint, st.tint); gl.uniform4f(u.geo, (DW + 2 * M) * KX, DH + 2 * M, (DH + M - EH) / (DH + 2 * M), 0); gl.uniform1f(u.ky, kyOf()); gl.uniform1f(u.up, UP); gl.uniform4f(u.vp, (CX + st.sx * S) / W * 2 - 1, 1 - (CY - (EH + st.sy) * S) / H * 2, S / W * 2, S / H * 2);
      gl.drawArrays(gl.TRIANGLES, 0, a.length / 8); gl.disableVertexAttribArray(1); };
    /* 흔들리는 등: 등 둘레의 천장 그림을 그물로 살짝 밀어 등만 움직여 보이게(가장자리는 그대로) */
    if (Math.abs(R.lamp) > .004) { const a = [], w = .78, n = 12, m = 6, Y = lampsAt(); for (const [y0, k, h] of [[Y[0], 1, .4], [Y[1], .6, 1.1]]) { const at = (i, j) => { const x = (i / n * 2 - 1) * w, y = (j / m * 2 - 1) * h, q = (1 - (x / w) ** 2) * (1 - (y / h) ** 2); return [[x + R.lamp * .06 * k * Math.sqrt(q), y0 + y, C - Math.abs(R.lamp) * .02 * q], [x, y0 + y, C]]; }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) for (const [p, s] of [at(i, j), at(i + 1, j), at(i, j + 1), at(i, j + 1), at(i + 1, j), at(i + 1, j + 1)]) a.push(...p, 1, ...s, 0); } tris(a); }
    use(pBlob, quad); const spot = (x, y, z, w, h, c, o) => { const k = E / (E + y); gl.uniform4fv(pBlob.u.r, rect(x - w, z + EH - h, x + w, z + EH + h, k)); gl.uniform4f(pBlob.u.k, c[0], c[1], c[2], o); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    if (b.kind === "ceil") spot(0, B.H.y - .2, -EH, .6, .16, [0, 0, 0], .5 * Math.min(1, u / .8)); for (const [x, y, w, o] of V.shade) spot(x, y, -EH, w * 1.5, w * .4, [0, 0, 0], o);
    tris(V.hole); tris(V.back); const K = b.man && R.man >= 0 && { t: st.t, up, img, has: (n) => !!tex[n], lit, light, rect, pic, spot: (...a) => { use(pBlob, quad); spot(...a); }, kyOf, C, EH, lintel: TOP - EH }; if (K) b.man(R, K, b, false); tris(V.front); if (K) b.man(R, K, b, true);
    use(pBlob, quad); for (const p of B.puffs) { const e = B.t - p.t; if (e < 0 || e > p.l) continue; const q = 1 - Math.exp(-e * 2.6), y = Math.max(.35, p.c[1] + p.v[1] * q / 2.6), z = Math.max(-1.45, p.c[2] + p.v[2] * q / 2.6 * 1.6), r = p.s + p.g * q, l = light(y); spot(p.c[0] + p.v[0] * q / 1.6, y, z, r, r * .8, [.3 * l + .03, .3 * l + .03, .27 * l + .03], p.a * Math.min(1, e / .05) * (1 - e / p.l) ** 1.5); }
  }
  /** 쥐떼 · 바퀴벌레떼(js/swarm.js). where: "hall" 복도 · "in" 승강기 안 · "pane" 닫힌 문의 바깥 유리 · "skin" 안쪽 면 */
  function swarm(where) {
    const light = (y) => { const L = lit(Math.max(0, y)); return Math.min(1.2, .05 + (L[0] + L[1] + L[2]) / 3); };
    EV.swarm.draw(st.swarm, where, { gl, prog, GREY, vp: [(CX + st.sx * S) / W * 2 - 1, 1 - (CY - (EH + st.sy) * S) / H * 2, S / W * 2, S / H * 2], up: where === "hall" ? UP : 0, tint: st.tint, grey: (st.grey || 0) * HUE, light, C: (2.6 - EH) * kyOf(), lamp: lampsAt(), cab: where === "pane" ? .3 * st.cab + .45 * Math.min(1, st.light[0]) : .75 * st.cab });
  }
  /** 문 바로 앞의 코앞 그림(튀어나오는 순간). 승강기 안 불빛만 받고 등이 꺼지면 같이 안 보임. 들어오는 두 장에는 옅은 자취 */
  function close(n) {
    const t = "near:" + n.n; if (!tex[t]) return; const h = Math.max(2.6, DW * KX * 1.02 * 16 / 9), w = h * 9 / 16, z = EH + h * .42 - h + n.z, side = n.flip ? [1, 0] : [0, 1], L = n.k * Math.min(1, st.cab);
    use(pBlob, quad); gl.uniform4fv(pBlob.u.r, rect(n.x * w - w * .8, z - h * .1, n.x * w + w * .8, z + h * 1.1)); gl.uniform4f(pBlob.u.k, 0, 0, 0, .75); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    for (const [e, a] of n.wake ? [[.16, .22], [.08, .4], [0, 1]] : [[0, 1]]) { const x = (n.x + Math.sign(n.x) * e * n.wake * 2) * w, dz = Math.sign(n.z) * e * h * n.wake; pic(t, x - w / 2, z + dz, x + w / 2, z + dz + h, side[0], side[1], L, a); }
  }
  /** js/burst.js 에 넘기는 자. proj 는 화면 자리와 원근(1/k), copy 는 지금까지 그린 화면을 떠 둠 */
  const kit = () => ({ gl, st, prog, up, bind, lit, WALL: WALL * KX, px: dot / S, has: (n) => !!tex[n], proj: (x, y, z) => { const k = E / (E + y), q = rect(x, z, x, z, k); return [q[0], q[1], 1 / k]; },
    copy: (n) => { gl.activeTexture(gl.TEXTURE0); const w = cv.width * SS, h = cv.height * SS; if (!tex[n]) { tex[n] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex[n]); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); } gl.bindTexture(gl.TEXTURE_2D, tex[n]); gl.copyTexImage2D(gl.TEXTURE_2D, 0, gl.RGB, 0, 0, w, h, 0); },
    blob: (x, y, z, w, h, c, a, hard) => { const k = E / (E + Math.max(-1.2, y)), v = hard ? [w / k, h / k] : [w, h]; use(pBlob, quad); gl.uniform4fv(pBlob.u.r, rect(x - v[0], z - v[1], x + v[0], z + v[1], k)); gl.uniform4f(pBlob.u.k, c, c * 1.01, c * .95, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } });
  /** 점 단위로 그리는 것(js/hang.js)에 넘기는 자. 자리는 문 한가운데 · 문턱이 (0, 0)인 점, 위가 + */
  const bits = (k) => { const px = dot / S; return { hw: Math.round(DW * KX / 2 / px), top: Math.round(TOP / px), o: st.door * DW * KX / 2 / px, w: cv.width, h: cv.height, x0: -CX / S / px, z1: CY / S / px, eye: EH / px, cab: st.cab, k,
    tex: (n, i) => { up(n, i); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST); }, has: (n) => !!tex[n], pic: (n, x, z, w, h, k, a = 1, u0 = 0, u1 = 1, v1 = 1) => pic(n, x * px, z * px, (x + w) * px, (z + h) * px, u0, u1, k, a, v1) }; };
  const HANG = () => st.hang.kind === "tentacle" ? EV.tentacle : EV.hang;
  /** 화면을 누른 자리(clientX, clientY) → bits 의 점 */
  const spot = (x, y) => { const b = bits(1), r = cv.getBoundingClientRect(); return [b.x0 + (x - r.left) / r.width * b.w, b.z1 - (y - r.top) / r.height * b.h, b]; };
  /** 점 자리 → 화면 px (spot 의 반대) */
  const px = (x, z) => { const b = bits(1), r = cv.getBoundingClientRect(); return [r.left + (x - b.x0) / b.w * r.width, r.top + (b.z1 - z) / b.h * r.height]; };
  const nearHas = (k) => !!tex["near:" + k];
  function pic(name, x0, z0, x1, z1, u0, u1, k, a = 1, v1 = 1, v0 = 0) {
    use(pTex, quad); bind(name); gl.uniform1i(pTex.u.a0, 0); gl.uniform4fv(pTex.u.r, rect(x0, z0, x1, z1)); gl.uniform4f(pTex.u.uv, u0, v1, u1, v0); gl.uniform4f(pTex.u.k, k, k, k * .98, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /** 화면 px 자리에 그림 */
  const at = (n, x, y, w, h, k) => pic(n, (x - CX) / S, (CY - y - h) / S, (x + w - CX) / S, (CY - y) / S, 0, 1, k);
  /** 층 표시창 숫자 */
  function sign(n) {
    if (n != null) { st.num = n; const lv = EV.rust.level(n); if (lv !== st.wear) { if (lv > (st.wear || 0)) { st.sag = st.t; st.sag1 = true; } else soil(lv); st.wear = lv; } } if (!lay || st.num == null) return; const [, , a, b] = lay.sign, P = Math.floor((b - 6) / 7), p = [4, 3, 2].find((p) => p <= P && 11 * p + 7 * Math.max(1, p - 2) <= a - 3) || 2, q = [p, p - 1, p - 2].find((q) => q > 0 && 11 * p + 7 * q <= a - 3) || 1, c = EV.cab.digits(st.num, p), near = (n, c) => { up(n, c); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST); };
    near("num", c); const w = 11 * p + 6 * q, x = -Math.floor(w / 2); if (lay.aq !== q || !tex.arr0) { lay.aq = q; for (let i = 0; i < 7; i++) near("arr" + i, EV.cab.arrow(q, i)); }
    lay.num = { w: c.width, h: c.height, x: x + 6 * q + 11 * p - c.width - (c.width < 8 * p ? 3 * p : 0), ax: x, aw: 5 * q, ah: 7 * q };          // 화살표 · 숫자 자리(표시창 가운데에서, 점)
  }
  function hall(h = 0) {
    use(pHall, quad); for (let i = 0; i < 6; i++) { bind(HN + i, i); gl.uniform1i(pHall.u["a" + i], i); }
    gl.uniform1fv(pHall.u.l, st.light); gl.uniform1f(pHall.u.gr, (st.grey || 0) * HUE); gl.uniform4f(pHall.u.geo, (DW + 2 * M) * KX, DH + 2 * M, (DH + M - EH) / (DH + 2 * M), 0); gl.uniform4f(pHall.u.cam, st.fx ? st.cx || 0 : 0, 0, st.fx ? st.cz || 0 : 0, .95 * KX); gl.uniform3fv(pHall.u.tint, st.tint); gl.uniform4fv(pHall.u.art, art4); gl.uniform4f(pHall.u.box, h, kyOf(), TOP - EH, WALL * KX); { const Q = st.low; gl.uniform4f(pHall.u.low, Q ? Q.z : 0, Q ? Q.s : 0, Q ? Q.soft : 1, Q ? 1 : 0); } gl.uniform2f(pHall.u.eye, st.eye || 0, WALL * KX); const x = (DW / 2 + M) * KX, e = (DH + M - EH) / (DH + 2 * M);
    for (const [z0, z1, v0, v1] of [[wide ? TOP + .05 : DH + M, EH, 0, e], [EH, -M, e, 1]]) { gl.uniform4fv(pHall.u.r, rect(-x, z0, x, z1)); gl.uniform2f(pHall.u.vv, v0, v1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  /** 젖은 바닥에 길게 비친 천장 등. 등이 꺼지면 같이 꺼짐. 어느 복도 그림이든 그 위에 얹음 */
  function wet(h = 0) {
    const see = Math.max(0, 1 - Math.abs(h) / 1.3); if (!see) return; use(pBlob, quad); for (let i = 0; i < 5; i++) { const k = E / (E + LY[i] - (st.fx ? st.cz || 0 : 0)), c = EH - (EH + 2.55) * k, G = st.grey || 0, v = st.light[i] * .2 * (art4[3] + (i ? 0 : 1.7) * G) * see; if (v < .01) continue;
      for (let j = 0; j < 9; j++) { const n = Math.sin(i * 7.1 + j * 12.9) * .5 + .5, z = c + h * k + (j - 4) * .085 + .03 * n, w = (.2 + .22 * n) * (.5 + k) * (1 - .62 * G), x = (n - .5) * .1 + (st.eye || 0) * (1 - k); if (z - h * k > EH - EH * k * .8) continue; gl.uniform4fv(pBlob.u.r, rect(x - w, z - .06, x + w, z + .06)); gl.uniform4f(pBlob.u.k, (.62 + .2 * G) * st.tint[0], (.68 + .06 * G) * st.tint[1], (.62 - .02 * G) * st.tint[2], v * (1 - Math.abs(j - 4) / 5.5)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
  }
  /** 물 새는 복도의 옅은 안개. 문에서 4.8m 보다 먼 곳에만 깔리고 천천히 흐름 */
  let T0 = 0; const hazy = (y) => { const q = Math.min(1, Math.max(0, (y - 4.8) / 6)); return MIST * q * q * (3 - 2 * q); };
  function mist() {
    const L = Math.min(1, st.light.slice(1, 5).reduce((a, v) => a + v, 0) / 3); use(pBlob, quad);
    for (const [y, a, w, v] of [[15, .5, 1.5, .11], [11, .34, 1.7, .17], [8, .26, 1.9, .23], [6, .16, 2.1, .31]]) { const k = E / (E + y), d = Math.sin(T0 * v + y) * .22; for (const [x, z0, z1, m] of [[d, -.5, 2.9, 1], [-d * 1.6 - .3, -.3, 1.5, .8], [d * 1.3 + .4, -.35, 1.2, .7]]) { gl.uniform4fv(pBlob.u.r, rect((x - w) * KX, z0, (x + w) * KX, z1, k)); gl.uniform4f(pBlob.u.k, .34, .43, .41, a * m * (.25 + .75 * L)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
  }
  /** 눈 쌓인 복도에 소리 없이 내리는 눈. 깊이 a ~ b(m) 의 것만 그려서 사람 앞뒤로 나뉨. 자리는 시각으로만 정해져 저장할 것이 없음 */
  const FLAKE = Array.from({ length: 84 }, (_, i) => { const r = (n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); }; return { x: r(1) * 2 - 1, y: .7 + r(2) * r(2) * 10, z: r(3), v: .26 + r(4) * .2, w: r(5) * 6.28 }; });
  const e_ = (f) => (f.x + 1 + T0 * (.22 + f.v * .5)) % 2;          // 바람에 실린 눈의 옆 자리 0 왼쪽 벽 ~ 2 오른쪽 벽
  function snow(a, b) {
    if (!tex.flake) { const c = document.createElement("canvas"); c.width = c.height = 1; const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, 1, 1); put("flake", c); }
    use(pTex, quad); bind("flake"); gl.uniform1i(pTex.u.a0, 0); gl.uniform4f(pTex.u.uv, 0, 1, 1, 0); const u = dot / S, top = EH + (2.6 - EH) * kyOf();
    for (const f of FLAKE) {
      if (f.y < a || f.y >= b) continue; const k = E / (E + f.y - (st.fx ? st.cz || 0 : 0)), q = (f.z + T0 * f.v / top) % 1, L = lit(f.y), l = Math.min(1, .16 + Math.sqrt(L[0]) * .62), o = Math.min(1, q * 8, (1 - q) * 14) * (.9 - .05 * f.y) * (SNOW > 1 ? Math.min(1, e_(f) * 5, (2 - e_(f)) * 5) : 1);
      const fx = SNOW > 1 ? e_(f) - 1 : f.x, X = (fx * WALL * KX + Math.sin(T0 * .7 + f.w) * .07) * k, Z = (top * (1 - q) - EH) * k + EH, n = f.y < 2.6 ? 2 : 1, x = Math.round(X / u) * u / k, z = (Math.round(Z / u) * u - EH) / k + EH;
      gl.uniform4fv(pTex.u.r, rect(x, z, x + n * u / k, z + n * u / k, k)); gl.uniform4f(pTex.u.k, .86 * l, .93 * l, .92 * l, o); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }
  /** 바닥의 오래된 끌린 자국 */
  function drag() { const B = EV.blood, k0 = B.kOf(B.FAR), k1 = B.kOf(B.NEAR), L = Math.min(1, .25 + st.light.slice(0, 4).reduce((a, v) => a + v, 0) / 4); if (!tex.trail) put("trail", B.trail()); pic("trail", -KX, EH - EH * k1, KX, EH - EH * k0, 0, 1, L); }
  /** 옆문 앞에 놓인 짐. 그보다 먼 사람과 문을 가림 */
  function boxes() { const [a, b, c, d] = BOX, X = (DW + 2 * M) * KX / 2, x = (u) => (u - .5) / (art4[0] / 2) * X, z = (v) => EH - (v - .42) / .58 * EH, k = Math.max(.62, Math.pow(Math.min(1.2, st.light[1] / .95), .45) * 1.2); use(pTex, quad); bind(HN + "box"); gl.uniform1i(pTex.u.a0, 0); gl.uniform4fv(pTex.u.r, rect(x(a), z(d), x(c), z(b))); gl.uniform4f(pTex.u.uv, 0, 1, 1, 0); gl.uniform4f(pTex.u.k, k, k, k, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  /** 등 뒤에서 비추는 빛이 먼지에 번진 것. 그 사람보다 조금 뒤에 깔아 어깨와 머리의 윤곽이 드러남 */
  function haze(f, X) { const k = E / (E + Math.max(0, f.y) + .9), q = st.back.haze * Math.min(1.2, Math.max(...st.light.slice(0, 5))); use(pBlob, quad); for (const [w, z0, z1, v] of [[1.25, -.2, 3.1, .34], [.62, .75, 2.35, .42]]) { gl.uniform4fv(pBlob.u.r, rect(X - w, z0, X + w, z1, k)); gl.uniform4f(pBlob.u.k, .3, .35, .33, v * q); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
  /** 실루엣 뒤 먼 안개 같은 옅은 빛(세기 a). 복도 그림은 그대로 두고 위에 깖 */
  function fog(a) {
    const k = E / (E + 12.5); use(pBlob, quad); if (st.red) { const q = st.red.light[4]; for (const [w, z0, z1, v] of [[1.9, -1.2, 3.3, .5], [1.1, -.2, 2.6, .7]]) { gl.uniform4fv(pBlob.u.r, rect(-w * KX, z0, w * KX, z1, k)); gl.uniform4f(pBlob.u.k, .58 * q, .035 * q, .025 * q, v * a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } return; }
    for (const [w, z0, z1, v] of [[1.5, -.9, 3.1, .5], [.8, -.1, 2.3, .55]]) { gl.uniform4fv(pBlob.u.r, rect(-w * KX, z0, w * KX, z1, k)); gl.uniform4f(pBlob.u.k, .3 + .02 * (st.grey || 0), .4 - .07 * (st.grey || 0), .39 - .07 * (st.grey || 0), v * a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }
  /** 층마다 붙어 있는 바깥 문틀. h 는 그 층이 올라간 높이. 발판은 사람보다 먼저, 윗틀 · 양옆은 나중에 */
  function gate(h, front) {
    const hw = DW * KX / 2, u = dot / S, D = EV.door, L = st.red ? [.42, .05, .045] : lit(1).map((v) => Math.min(1.25, .3 + Math.sqrt(Math.max(0, v)) * .85)), tint = (n, x0, z0, x1, z1, k) => { use(pTex, quad); bind(n); gl.uniform1i(pTex.u.a0, 0); gl.uniform4fv(pTex.u.r, rect(x0, z0, x1, z1)); gl.uniform4f(pTex.u.uv, 0, 1, 1, 0); gl.uniform4f(pTex.u.k, L[0] * k, L[1] * k, L[2] * k, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    if (!front) { const s = Math.round(Math.min(1.5, (EH - h) / EH) * D.SILL) * u; if (s > 0) tint("gsill", -hw, h, hw, h + s, .82); return; }
    tint("gside", -hw, h, hw, h + TOP, .8); const e = Math.round(Math.max(0, Math.min(1.7, (TOP - EH + h) / (TOP - EH))) * D.HEAD) * u; if (e > 0) tint("ghead", -hw, h + TOP - e, hw, h + TOP, .8);
  }
  /** 문 높이의 z0 ~ z1(m)만 그리기 */
  const clip = (z0, z1) => { const y = (z) => Math.round((H - CY + (z + st.sy) * S) / H * cv.height) * SS, a = Math.max(0, y(z0)), b = y(z1); gl.scissor(0, a, cv.width * SS, Math.max(0, b - a)); };
  /** 한 층: 복도 → 발판 → 사람 → 문틀 */
  function storey(h, far, trail) {
    hall(h); wet(h); UP = h; if (st.fog > .01 && !st.low) fog(st.fog); if (MIST) mist(); if (trail) drag(); if (st.flood && !tier) EV.flood.hall(ruler(), false); UP = 0; gate(h, false); UP = h; const c = SNOW ? st.figs.reduce((a, f) => (f.y > 0 ? Math.min(a, f.y) : a), 99) : 0; if (SNOW) snow(c, 99); far(); if (SNOW) { UP = h; snow(0, c); } UP = 0; gate(h, true);
  }
  /** 피(js/flood.js)에 넘기는 자 */
  let tier = 0; const ruler = () => ({ gl, prog, quad, use, W, H, CX, CY, S, cw: cv.width, ch: cv.height, SS, rect: (...a) => { const u = UP; UP = 0; const b = rect(...a); UP = u; return b; }, up: UP, m: st.move, t: T0, EH, KX, ky: kyOf(), wall: WALL * KX, hw: DW * KX / 2, top: TOP, cab: st.cab });
  let lits = [];                                                          // 내려가는 동안 창 너머로 보이는 불 켜진 층의 높이(m)
  function draw(t) {
    hang(); setHall(st.hall); T0 = t;
    st.t = t; { const b = st.burst, q = b ? Math.min(1, Math.max(0, (t - b.t - .2) / .45)) : 0; st.eye = b ? b.lean * q * q * (3 - 2 * q) * Math.min(1, st.door) : 0; }          // 벽 · 난간 쪽으로 몸을 기울여 봄(js/burst.js). 문이 닫히면 제자리
    const s = st.shake; st.sx = s ? Math.sin(t * 61) * .012 * s + Math.sin(t * 37) * .01 * s : Math.sin(t * .7) * .0018; st.sy = s ? Math.sin(t * 53) * .014 * s : Math.sin(t * 1.1) * .0022;
    const B = EV.door.state(t); st.push = B && B.push; if (st.fx) st.sy = (st.jy || 0); if (wide) { const d = dot / S; st.sx = s ? Math.round(st.sx / d) * d : 0; st.sy = s || st.fx ? Math.round(st.sy / d) * d : 0; }      // 도트가 어른거리지 않게 점 단위로만 흔듦
    if (B) { st.sx += Math.round(B.sx) * dot / S; st.sy += Math.round(B.sy) * dot / S; } const LB = st.light; for (const k of ["back", "low"]) if (st[k] && !st.move) { if (st[k].mv) st[k] = null; else st.light = st[k].lamp; } if (st.breach) { const b = st.breach; if (!b.B) b.B = EV.breach.make(b.kind, (2.6 - EH) * kyOf(), b.seed); EV.breach.cue(b, t - b.t); const q = EV.breach.run(b.B, t - b.t, WALL * KX, b); if (q) st.light = st.light.map((v, i) => v * (q.light[i] == null ? 1 : q.light[i])); } if (B && B.dark < 1) st.light = LB.map((v) => v * B.dark); if (st.cold > 0) st.light = st.light.map((v, i) => v * (1 - st.cold * (i ? .72 : .22)));     // 두고 온 주민만 가까운 등 하나 아래 남음
    if (st.swarm) EV.swarm.run(st.swarm, t, { X: WALL * KX, C: (2.6 - EH) * kyOf(), HW: DW * KX / 2, door: st.door, TOP, LY: lampsAt()[0], WIN: { ...EV.door.WIN, ...(EV.fx.win ? EV.fx.win() : {}) } });          // 쥐떼 · 바퀴벌레떼
    const RT = st.tint, RG = st.grey, RF = st.fog; if (st.red) { st.light = st.red.light; st.tint = st.red.tint; st.grey = 0; st.fog = 1; }          // 붉은 비상등(js/red.js)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, cv.width * SS, cv.height * SS); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const open = st.door > .004, m = st.move, sy = st.sy, far = () => { st.tier = tier; if (st.ghost) EV.hang.ghost(t, bits(1)); let L = st.figs.filter((f) => f.y > 0); if (st.breach && !tier) { const y = EV.breach.HOLE[st.breach.kind].y; both(L.filter((f) => f.y > y)).forEach(body); breach(); L = L.filter((f) => f.y <= y); } if (st.swarm && !tier) swarm("hall"); depth(L); if (st.near) close(st.near); if (st.hang && !tier) HANG().back(t, bits(1)); };
    let glowIn = 1; tier = 0;                                                       // 창으로 복도 빛이 들어오는 정도(콘크리트를 지날 때 승강기 안이 조금 어두워짐)
    if (m) {                                                              // 내려가는 동안: 복도 → 바닥 끝 철제 띠 → 콘크리트 → 다음 층이 한 덩어리로 올라감
      const p = Math.min(1, Math.max(0, (t - m.t) / m.d)), q = st.fx ? st.fx.q(t - m.t, m) : p * p * (3 - 2 * p) * m.n, GAP = EV.door.GAP * (m.gap || 1), G = TOP + GAP, i = Math.floor(q), u = dot / S, hw = DW * KX / 2;
      const own = st.back || st.low; if (own) own.mv = 1; const low0 = st.low; const L0 = st.light, F0 = st.figs, D0 = st.doors, g0 = st.fog, y0 = st.grey; let see = 0; lits = []; gl.enable(gl.SCISSOR_TEST);
      for (const j of [i, i + 1]) {
        tier = j; const R1 = st.red, T1 = st.tint, Q = st.pass && st.pass[j], h = Math.round((q - j) * G / u) * u; if (h > -TOP && h < TOP) {
          st.light = (Q && Q.light || (!j && own ? own.lamp : L0)); st.low = j ? null : low0; st.doors = j ? [] : D0; st.figs = Q && Q.figs || (j ? [] : F0); st.fog = j ? 0 : g0; st.grey = Q && Q.grey != null ? Q.grey : y0; clip(Math.max(0, h), Math.min(TOP, h + TOP)); setHall(!j ? st.hall : j === m.n ? st.next || "h01" : "h01"); if (Q && Q.red) { st.red = Q.red; st.tint = Q.red.tint; st.grey = 0; st.fog = 1; }          // 붉은 비상등이 켜진 층을 지나감(js/passby.js)
          storey(h, () => { if (!j || Q) far(); }, j === m.n ? m.trail : !j && st.trail); st.red = R1; st.tint = T1;
          if (st.light[0] > .05) lits.push([Math.max(0, h), Math.min(TOP, h + TOP)]);
          see += Math.max(0, Math.min(2.3, h + TOP) - Math.max(.8, h)) / 1.5 * Math.min(1, st.light[0] * 1.4);
        }
        if (h > 0 && h < TOP + GAP) {
          const g = GAP, e = EV.door.GAP, rare = m.mark === j ? 1 : 0; clip(Math.max(0, h - g), Math.min(TOP, h)); for (let k = 0; k < (m.gap || 1); k++) if (h - k * e > 0 && h - (k + 1) * e < TOP) pic("shaft" + (k ? 0 : rare), -hw, h - (k + 1) * e, hw, h - k * e, 0, 1, m.wall || .92);          // m.gap 배로 긴 콘크리트(유리에 비치는 장면이 끊기지 않게)
          const n = !st.blank && m.from && EV.fx.label(m.from, j + 1); if (n) { if (!tex["lv" + n]) put("lv" + n, EV.door.level(n)); const z = h - g + Math.round(e * .2 / u) * u, x = -Math.round(hw * .51 / u) * u; pic("lv" + n, x - 26 * u, z, x + 26 * u, z + 28 * u, 0, 1, (m.wall || .92) * .85); }
        }
      }
      tier = 0; gl.disable(gl.SCISSOR_TEST); setHall(st.hall); st.light = L0; st.low = low0; st.figs = F0; st.doors = D0; st.fog = g0; st.grey = y0; st.q = q; glowIn = .72 + .28 * Math.min(1, see);
    } else if (open || wide) { const e = st.dip ? t - st.dip.t : 9; storey(e < 2.4 ? Math.round((e < .1 ? Math.sin(e / .1 * 1.571) : Math.exp(-(e - .1) * (st.dip.k >= 1.3 ? 2.3 : 3.6)) * Math.cos((e - .1) * 11)) * 5 * st.dip.k) * dot / S : 0, far, st.trail); }          // 탄 사람의 무게로 승강기가 내려앉은 만큼 복도가 위로 올라감
    if (wide && st.wear != null && worn !== st.wear && (st.sag == null || t - st.sag > .1 || t < st.sag)) soil(st.wear);          // 등이 약해진 사이에 얼룩이 늘어남
    const zt = wide ? TOP : DH, hw = DW * KX / 2, px = dot / S, o = Math.round(st.door * hw / px) * px, sg = st.sag == null ? 1 : EV.rust.sag(t - st.sag, st.sag1), c = st.cab * (1 - .17 * (st.hurt || 0)) * (1 - (st.curse || 0)) * (st.calm ? 1 : sg) * glowIn * (B ? .35 + .65 * B.dark : 1) * (1 - .34 * (st.cold || 0)), d = wide ? "wdoor" : "door";
    if (st.swarm) { if (st.door < .5) swarm("pane"); }
    const onGlass = (st.marks.length ? EV.fx.marks(t) : []).concat(st.glass || []); if (onGlass.length && st.door < .996) { const put1 = (g) => { const o2 = g.x < 0 ? -o : o, F = Math.min(1, KX * .72), X = g.x * KX + o2 + (g.off || 0) * F, w = g.w * F, z = 1.4 + (g.z - 1.4) * F; const xa = X - w / 2, xb = X + w / 2, ca = g.one && g.x > 0 ? Math.max(xa, 0) : xa, cb = g.one && g.x < 0 ? Math.min(xb, 0) : xb; pic(g.n, ca, z, cb, z + g.h * F, (ca - xa) / w, (cb - xa) / w, g.k || 1, g.a, g.v || 1); };
      for (const g of onGlass) if (g.a > .004) { if (!g.ref) { put1(g); continue; } if (!m) continue;          // ref 유리에 비친 것: 바깥이 어두운 높이에서만 보이고, 불 켜진 층이 지나가는 만큼 씻겨 나감(서서히 나타나지 않음)
        gl.enable(gl.SCISSOR_TEST); let z = 0; for (const [a, b] of lits.slice().sort((p, q) => p[0] - q[0]).concat([[TOP, TOP]])) { if (a > z) { clip(z, a); put1(g); } z = Math.max(z, b); } gl.disable(gl.SCISSOR_TEST); } }
    if (st.sheet) { EV.flood.sheet(ruler()); const F = Math.min(1, KX * .72); for (const g of EV.flood.hands(t)) pic(g.n, g.x * KX - g.w * F / 2, 1.4 + (g.z - 1.4) * F, g.x * KX + g.w * F / 2, 1.4 + (g.z - 1.4 + g.h) * F, 0, 1, g.k); }          // 바깥 유리를 덮는 피(js/flood.js). 문 그림 뒤라 창으로만 보임
    const K2 = st.skew || [0, 0], oL = Math.max(0, o - Math.round(K2[0] * hw / px) * px), oR = Math.max(0, o - Math.round(K2[1] * hw / px) * px);          // 뻑뻑한 문짝은 덜 들어감(js/stiff.js)
    if (st.door < .996 || st.skew) {
      gl.enable(gl.SCISSOR_TEST); const x0 = Math.round((CX - hw * S) / W * cv.width) * SS; gl.scissor(x0, 0, dw * SS, cv.height * SS);          // 문은 문틀 안쪽 주머니로 들어감
      if (o > 0) {                                                       // 문 두께(복도 빛을 받는 옆면)와 그 뒤 그늘
        const L = Math.min(.8, .2 + st.light[0] * .62), e = Math.max(1, Math.min(4, Math.round(o / px * .055) + 1)) * px, sh = 7 * px, f = Math.min(1, o / px / 6);
        for (const s of [-1, 1]) { const o = s < 0 ? oL : oR, a = s * o, b = s * (o - e), z = s * (o - e - sh); pic("dusk", b, 0, z, zt, 0, 1, 1, .7 * f); if (o > e) { pic("edge", Math.min(a, b), 0, Math.max(a, b), zt, 0, 1, L); pic("edge", Math.min(b, b + s * px), 0, Math.max(b, b + s * px), zt, 0, 1, L * .45); } }
      }
      const P = B ? B.push.map((v) => Math.round(v) * px) : [0, 0];       // 맞으면 이쪽으로 밀려 커 보이고 가운데가 살짝 벌어짐
      if ((P[0] > 0 || P[1] > 0) && o < 3 * px) pic("edge", -P[0] * .6, 0, P[1] * .6, zt, 0, 1, .8 * Math.min(1, st.light[0] * 1.3));
      if (EV.marks) { const m = EV.marks.tick(t) || (!tex.marks && EV.marks.cv); if (m) { up("marks", m); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST); } if (tex.marks && !EV.marks.empty) { const k = Math.min(1, c * .95 + .1); pic("marks", -hw - oL - P[0] * 1.6, -P[0], -oL - Math.max(0, P[0]) * .5, zt + P[0], 0, .5, k); pic("marks", oR + Math.max(0, P[1]) * .5, -P[1], hw + oR + P[1] * 1.6, zt + P[1], .5, 1, k); } }          // 유리에 남은 흔적(js/marks.js). 문 그림 바로 뒤라 창틀이 가장자리를 가림
      pic(d, -hw - oL - P[0] * 1.6, -P[0], -oL - Math.max(0, P[0]) * .5, zt + P[0], 0, .5, c * (1 + P[0] / px * .02)); pic(d, oR + Math.max(0, P[1]) * .5, -P[1], hw + oR + P[1] * 1.6, zt + P[1], .5, 1, c * (1 + P[1] / px * .02));
      if (st.blood) { const n = "stain" + st.blood; if (!tex[n]) put(n, EV.marks.frame(EV.blood.leaf(Math.round(hw * 2 / px), Math.round(zt / px), st.blood))); pic(n, -hw - oL, 0, -oL, zt, 0, .5, c); pic(n, oR, 0, hw + oR, zt, .5, 1, c); }
      if (o > 0 && !st.move) { const f = Math.min(1, o / px / 3) * (1 - .75 * st.door) * Math.min(1, st.light[0] * 1.3), w = 13 * px; pic("leak", -oL - w, 0, -oL + w, zt, 0, 1, 1, f * .5); pic("leak", oR - w, 0, oR + w, zt, 0, 1, 1, f * .5); }          // 문틈에서 문 앞면으로 번지는 빛
      pic("dusk", -hw, 0, -hw + 9 * px, zt, 0, 1, 1, .85); pic("dusk", hw, 0, hw - 9 * px, zt, 0, 1, 1, .85); gl.disable(gl.SCISSOR_TEST);            // 틀이 문보다 앞이라 생기는 그늘
    }
    if (wide) {
      pic("wcab", -CX / S, (CY - H) / S, (W - CX) / S, CY / S, 0, 1, c); const [x, y, w, h] = lay.close; const b = st.press || { q: 0, lift: 0 }; at("wbtn" + b.q, x - w / 2, y - h / 2 - b.lift * dot, w, h, c * (st.btn || b.q || st.closing ? 1.02 : .82));
      const n = lay.num; if (n) { const X = W / cv.width; const x0 = Math.round(lay.sign[0] / X), y0 = Math.round(lay.sign[1] / dot); if (!st.blank) at("num", (x0 + n.x) * X, (y0 - (n.h >> 1)) * dot, n.w * X, n.h * dot, 1); const ax = (x0 + n.ax) * X, ay = (y0 - (n.ah >> 1)) * dot; pic("arr" + (st.move ? Math.floor(t * 9) % 7 : 0), (ax - CX) / S, (CY - ay - n.ah * dot) / S, (ax + n.aw * X - CX) / S, (CY - ay) / S, 0, 1, 1, 1, st.up ? 0 : 1, st.up ? 1 : 0); }          // st.up 도로 올라감(js/ride.js)
      const K = st.key != null && lay.keys && lay.keys.find((k) => k[3] === st.key); if (K) { const id = "key" + K[3] + "_" + K[2]; if (!tex[id]) { up(id, EV.cab.lit(K[3], K[2])); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST); } const X = W / cv.width, r = K[2] + 16; at(id, Math.round(K[0] - r / 2) * X, Math.round(K[1] - r / 2) * dot, r * X, r * dot, c); }          // 누르지 않은 층 단추가 켜짐
    }
    else { if (W > S * 2.05 || H > S * 2.9) pic("cab", -2.7, -.75, 2.7, 2.85, 0, 1, c); pic("mid", -1.05, -.75, 1.05, 2.85, 0, 1, c); }
    if (wide && H - CY > 8 * dot) {                                         // 승강기 바닥: 열린 문으로 들어온 복도 빛 → 그 빛을 가리는 사람의 그림자
      const zb = (CY - H) / S, a = Math.min(1, st.light[0] * 1.15) * (m ? 0 : 1); if (o > 0 && a > .02) pic("flight", -hw * 1.6 * o / hw, zb, hw * 1.6 * o / hw, 0, 0, 1, 1, a);
      if (o > hw * .3 && a > .02) for (const f of st.figs) { if (f.y > 1.9 || f.y < -.75 || f.ceil || f.over || f.cross || f.ghost || f.peek || f.exit) continue; const k = E / (E + f.y), zf = Math.min(0, EH - EH * k), w = .62 * (f.h / 1.7) * (.7 + .3 * k), X = f.x * KX * (1 + .3 * (1 - k)); if (zf > zb) pic("fshade", X - w, Math.min(zb, zf - .2), X + w, zf, 0, 1, 1, a * .8 * Math.min(1, (1.9 - f.y) / 1.3) * (1 - (f.clear || 0))); }
    }
    if (st.flood && wide && H - CY > 8 * dot) EV.flood.hall(ruler(), true);          // 문턱을 넘어온 피
    if (wide && EV.finger) EV.finger.draw(t, { u: S / dot, o: o / px, door: st.door, hw: hw / px, sill: H - CY > 8 * dot ? -16 : 9, has: (n) => !!tex[n], tex: (n, i) => { up(n, REF && n !== "fpud" && n !== "grab" ? ash(i) : i); for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, f, gl.NEAREST); }, pic: (n, x, y, w, h, k, a) => pic(n, x * px, y * px, (x + w) * px, (y + h) * px, 0, 1, k * c, a) });          // 문틈에 끼였다 떨어진 손가락(js/finger.js)
    if (st.shroud) { gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.round((CX - hw * S) / W * cv.width) * SS, Math.round((H - CY) / H * cv.height) * SS, dw * SS, Math.round(zt * S / H * cv.height) * SS); EV.shroud.draw(t, { hw, top: zt, px, pic: (n, x0, z0, x1, z1, u0, u1, k) => pic(n, x0, z0, x1, z1, u0, u1, k * Math.max(.3, c)) }); gl.disable(gl.SCISSOR_TEST); EV.shroud.inside(t, { x0: -CX / S, x1: (W - CX) / S, z0: (CY - H) / S, z1: CY / S, px, pic: (n, x0, z0, x1, z1, u0, u1, k) => pic(n, x0, z0, x1, z1, u0, u1, k * Math.max(.3, c)) }); }          // 위쪽 문틈에서 흘러내린 머리카락(js/shroud.js). 문틀 안에만. inside 는 못 떼어 냈을 때 승강기 안으로 넘어온 것
    if (st.hang) HANG().hands(t, bits(c));          // 거꾸로 매달린 주민의 손(문틀 위)
    if (st.fx && m && !(st.shroud && st.shroud.f0 != null && st.shroud.free == null)) { const G = TOP + EV.door.GAP * (m.gap || 1), f = ((st.q % 1) + 1) % 1, z = (f < .5 ? f : f - 1) * G, v = st.fx.v(t - m.t, m) * .55; for (const g of [z, z + G, z - G]) { pic("beam", -CX / S, g + TOP * .3, -hw, g + TOP * .8, 0, 1, 1, v); pic("beam", hw, g + TOP * .3, (W - CX) / S, g + TOP * .8, 0, 1, 1, v); } }          // 층을 지날 때 틀과 버튼 판을 훑는 빛
    /* 두고 온 사람의 물건: 문턱 안쪽에 왼쪽부터 하나씩 쌓임. 문과 걸어오는 사람보다 앞 */
    { const Z = H - CY > 8 * dot ? 17 : 0; let x = Math.round(-hw / px) + 9; for (const it of st.items.slice(-7)) { const [w, h] = EV.fx.ITEM[it.n], e = t - it.t, a = Math.min(1, e / .3), up = e < .28 ? Math.round(5 * (1 - (e / .28) ** 2)) : 0; if (it.n === "torch") { use(pBlob, quad); gl.uniform4fv(pBlob.u.r, rect((x + w - 6) * px, (-5 - Z) * px, (x + w + 26) * px, (15 - Z) * px)); gl.uniform4f(pBlob.u.k, .95, .88, .62, .3 * a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } use(pBlob, quad); gl.uniform4fv(pBlob.u.r, rect((x - 2) * px, (-4 - Z) * px, (x + w + 2) * px, (3 - Z) * px)); gl.uniform4f(pBlob.u.k, 0, 0, 0, .75 * a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); pic("it:" + it.n, x * px, (up - Z) * px, (x + w) * px, (up - Z + h) * px, 0, 1, c * .95, a); x += w + 5; } }
    { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, wide && tallNow ? Math.round((CX * 2 - (CX - hw * S) + 8 * dot) / W * cv.width) * SS : cv.width * SS, cv.height * SS); const I = both(st.figs).filter((f) => f.y <= 0).sort((a, b) => b.y - a.y); I.filter((f) => !f.wide).forEach(body); if (st.swarm) swarm("in"); gl.disable(gl.SCISSOR_TEST); if (st.swarm) swarm("skin"); I.filter((f) => f.wide).forEach(body); }     // 안에 들어온 사람은 바닥과 문틀보다 앞. 버튼 판은 덮지 않음(f.wide 는 끝난 순간 화면 가득 덮치는 것이라 버튼 판까지 덮음)
    if (B) for (const [x, z, a, n] of B.dust) { if (z > zt) continue; const X = Math.round(x * hw / px) * px, Z = Math.round((zt - z) / px) * px; use(pTex, quad); bind("dust"); gl.uniform1i(pTex.u.a0, 0); gl.uniform4fv(pTex.u.r, rect(X, Z, X + n * px, Z + n * px)); gl.uniform4f(pTex.u.uv, 0, 1, 1, 0); gl.uniform4f(pTex.u.k, c, c, c, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    if (st.spray) { const e = Math.min(1, (t - st.spray.t) / .16), n = "spray" + st.spray.k, a = W / H, s = .55 + .45 * (1 - (1 - e) * (1 - e)); if (!tex[n]) put(n, EV.blood.spray(cv.width, cv.height, st.spray.k)); pic(n, -hw * 1.35 * s, zt * (.5 - .56 * s), hw * 1.35 * s, zt * (.5 + .56 * s), 0, 1, Math.max(.45, c)); }
    if (st.hang) HANG().over(t, bits(1));
    if (st.moth && lay) { const [x, y, w] = lay.close; EV.moth.draw(t, { W, H, dot, close: [x, y, w], far: [CX, CY - EH * S], cab: c, has: (n) => !!tex[n], tex: bits(1).tex, pic: (n, x, y, w, h, k, a) => pic(n, (x - CX) / S, (CY - y - h) / S, (x + w - CX) / S, (CY - y) / S, 0, 1, k, a) }); }          // 눈앞에 붙은 나방(js/moth.js). 버튼 판까지 덮음
    st.light = LB; if (st.red) { st.tint = RT; st.grey = RG; st.fog = RF; }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); use(pDot, quad); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fboTex);
    gl.uniform1i(pDot.u.a0, 0); gl.uniform2f(pDot.u.n, cv.width, cv.height); gl.uniform1f(pDot.u.g, st.gamma || 1); gl.uniform4f(pDot.u.r, -1, -1, 1, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (EV.glass) EV.glass.draw(t, Math.min(1, c), m ? st.q * (TOP + EV.door.GAP * (m.gap || 1)) * S : 0);          // 유리 위에 곱게 그리는 층(js/glass.js). 내려가는 만큼 뒤에 있는 것이 위로 올라감(CSS 화소)
  }
  /** 이 복도에서 옆문을 쓸 수 있는 쪽 */
  const doors = (n) => ["L", "R"].filter((c) => !((HALLS[n] || HALLS.h01).no || "").includes(c)).join(""), flat = (n) => !tallNow && !!(HALLS[n] || {}).wno;          // flat: 컴퓨터(가로) 그림에 옆문이 없는 복도
  return { human: HUMAN, near: nearHas, spot, px, fetchHall, hang, doors, flat, HALLS, set lens(v) { lens = v; }, fit, get KX() { return kx(); }, get TOP() { return lens ? lens.top : TOP; }, get HW() { return DW * kx() / 2; }, get WALL() { if (lens) return room(lens).WALL; setHall(st.hall); return WALL; }, get aisle() { return lens ? room(lens).aisle : !!(HALLS[st.hall] || {}).aisle && tallNow; }, get side() { if (lens) return room(lens).SIDE; setHall(st.hall); return SIDE; }, put, patch, img, init, draw, st, geo: () => ({ CX, CY, S, KX, E, EH }), size, sign, LY, rest };
})();
