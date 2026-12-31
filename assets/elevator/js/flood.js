/**
 * 심야 승강기 — 빨간 피(화면팀 19, 콜린스 2026-12-31 「피를 잘 활용해보자. 배경은 칙칙하고 검정색이니, 빨강색이 극대화 되는 것 같아」)
 * 새 그림 없이 점마다 셈해서 그림. 셋 다 판단이 없는 빈 층에서만 나오므로 사람을 고르는 단서가 되지 않음
 *  E:soak  등이 나갔다 켜지면 벽의 핏줄기 · 바닥의 끌린 자국과 손자국 → 다시 나갔다 켜지면 없음 → 한 번 더, 이번에는 피가 바닥을 타고 다가옴
 *  E:creep 복도 끝에서 피가 소리 없이 흘러와 문턱을 넘고, 문을 닫아도 문 밑으로 배어 나옴. 내려가는 동안 문턱 틈으로 빠짐
 *  E:sheet 문이 닫힌 뒤 창 위에서 피가 흘러내려 유리를 다 덮고, 바깥에서 누가 손으로 닦아 내림. 내려가는 동안 씻김
 * st.flood = {walls 0~1, floor 다가온 만큼(그 자리의 원근 k), pool 승강기 안으로 넘어온 만큼} · st.sheet = {t 시작, wipe:[[x, 위, 아래, 시작]], rinse 씻기기 시작한 때}
 * 색은 아래 두 셰이더에만. 얇으면 젖은 빨강, 두꺼우면 검붉음. 흐림 · 페이드 없음(점마다 있거나 없음)
 */
window.EV = window.EV || {};
EV.flood = (function () {
  const S = EV.stage, st = S.st;
  const VS = "attribute vec2 p;uniform vec4 r;void main(){gl_Position=vec4(mix(r.xy,r.zw,p),0.,1.);}";
  const HEAD = `precision highp float;uniform vec4 scr;uniform vec4 cam;uniform vec2 dt;uniform float t;
    float h1(float n){return fract(sin(n*91.345)*437.585);}float h2(vec2 p){p=fract(p*vec2(.1031,.1131));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y*13.7);}
    float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
    float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
    float fb(vec2 p){return n2(p)*.56+n2(p*2.3+7.)*.29+n2(p*5.1+3.)*.15;}
    /* 점 하나(3 x 3)를 한 번에: 도트 화면의 점과 맞춤 */
    vec2 at(){vec2 q=(floor(gl_FragCoord.xy/3.)+.5)*dt;return vec2((q.x-scr.x)/scr.z,(q.y-scr.y)/scr.z);}`;
  /* 두 번 그림. md 0: 뒤 그림에 곱함(2 x 색 x 그림)이라 벽과 바닥의 결 · 등 빛이 그대로 붉게 물듦 · 마지막: 젖은 빛과 반사를 더함. 복도는 등 밑만 한 번 더 곱해 밝힘 */
  /* 복도 · 승강기 바닥. cam = (벽 x, 천장 높이(눈에서), 세로 비율, 가로 비율) · v = (벽, 바닥이 온 k, 안쪽이면 1, 승강기 불) */
  const FS = `${HEAD}uniform float l[5];uniform vec4 v;uniform float hw;uniform float op;uniform float md;
    /* 바닥을 짚은 손자국: q 손바닥 가운데에서(m), 손가락 다섯은 끝이 둥근 막대 */
    float seg(vec2 q,vec2 a,vec2 b,float r){vec2 d=b-a;return length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.,1.))-r;}
    float palm(vec2 q){float d=length(q*vec2(1.,.92))-.052;d=min(d,seg(q,vec2(-.036,.04),vec2(-.056,.125),.0125));d=min(d,seg(q,vec2(-.013,.05),vec2(-.018,.15),.0125));d=min(d,seg(q,vec2(.012,.05),vec2(.020,.145),.0125));d=min(d,seg(q,vec2(.036,.04),vec2(.056,.115),.011));return min(d,seg(q,vec2(.045,-.01),vec2(.095,.045),.013));}
    /* 흘러내린 줄기: 칸마다 하나, 굵기와 길이가 다르고 끝에 방울이 맺힘. (덮인 정도, 방울) */
    vec2 run(float u,float z,float c,float has,float len,float o){float i=floor(u/c),f=fract(u/c)-.5,r=h1(i+o),h=h1(i*1.7+o+3.),w=(.10+.22*h1(i+o+8.))*(.75+.4*n1(z*6.+i)),top=1.75+.95*h,bot=top-len*(.25+h1(i+o+5.))-.05*t*v.x*h;f+=.10*(n1(z*3.+i*9.)-.5);
      if(r>has||z>top)return vec2(0.);float tip=smoothstep(.10,0.,abs(z-bot-.03)),q=step(abs(f),w*(1.+.45*tip))*step(bot,z);return vec2(q,q*tip);}
    void main(){vec2 s=at();float U=scr.w,fl=1.5-U,cl=cam.y+U,kx=abs(s.x)/cam.x,kf=s.y<0.&&fl>0.?-s.y/fl:0.,kc=s.y>0.&&cl>0.?s.y/cl:0.,k=max(kx,max(kf,kc));bool in_=v.z>.5;
    if(in_){if(s.y>0.||kf<1.&&(kf<.955||abs(s.x)>op))discard;k=kf;kx=0.;}else if(k>1.||k<.06)discard;
    float y=1.9/k-1.9,X=s.x/k/cam.w,Y=s.y/k-U,z=1.5+(Y>0.?Y/cam.z:Y),b=0.,W=cam.x/cam.w,L=0.;vec3 Q=vec3(X,y,z),m=vec3(0.),c=vec3(0.);
    for(int i=0;i<5;i++){vec3 d=vec3(0.,1.9+3.2*float(i),1.5+cam.y/cam.z)-Q;L+=l[i]*exp(-dot(d.xy,d.xy)*.42)*1.15;}          /* 등 바로 밑만 밝음 */
    if(in_)L=v.w*.3+l[0]*.1;else L*=smoothstep(.10,.30,k);
    if(kf>=k){                                                                                    /* 바닥 */
      float f=v.y*(1.+.13*(n1(X*1.7+3.)-.5)+.07*(n1(X*5.3+1.)-.5)+.025*(n1(X*17.)-.5)),e;
      for(int i=0;i<6;i++){float j=float(i),x0=-.95+.37*j+.16*(h1(j+2.)-.5)+.09*sin(y*2.1+j*2.),w=.10+.17*h1(j+7.),q=(X-x0+.018*sin(y*9.+j))/w;if(abs(q)<1.)f=max(f,v.y*(1.+(.10+.42*h1(j+4.)*h1(j+11.)*2.)*(.55+.45*min(1.,v.y*1.6))*(.55*pow(1.-q*q,2.2)+.45*pow(max(0.,1.-q*q*9.),.6))));}          /* 먼저 뻗는 가는 줄기 */
      if(in_){float w=hw*min(.93,.55+4.*(v.y-1.))+.10*(n2(vec2(y*5.,s.x>0.?3.:9.))-.5);if(abs(X)>w)discard;f=1.+(v.y-1.)*(1.25-.75*pow(abs(X)/w,2.))+(v.y-1.)*.6*(n1(X*6.7+1.)-.5);}
      if(!in_)f*=1.-.9*smoothstep(.70,.90,abs(X)/W+.10*(n1(y*2.3+(X>0.?5.:0.))-.5)+.05*(n1(y*7.+X)-.5));          /* 벽 밑까지 차지 않고 바닥에 납작하게 */
      e=(f-k)/k;float sm=0.;
      if(e<0.){if(v.x<=0.||in_)discard;                                                       /* 끌린 자국과 튄 방울 */
        float mid=.22*sin(y*.75+.6),g=abs(X-mid)/.40,st_=n2(vec2((X-mid)*17.,y*.55))*.62+n2(vec2((X-mid)*46.,y*1.3))*.38;vec2 ce=vec2(X*5.5,y*3.2),ci=floor(ce),cf=fract(ce)-.5;float dr=step(length((cf-.5*(vec2(h2(ci+3.),h2(ci+8.))-.5))*vec2(1.,.8)),.05+.20*pow(h2(ci),4.))*step(.50,n2(vec2(X*1.3+4.,y*.7)));
        sm=step(.40+.42*g*g,st_)*step(g,1.);
        for(int i=0;i<3;i++){float j=float(i);vec2 p0=i==0?vec2(-.42,.42):i==1?vec2(.50,.95):vec2(-.52,1.75),d=vec2(X,y)-p0;d.y*=.62;float an=(h1(j+3.)-.5)*.7;vec2 q=vec2(d.x*cos(an)-d.y*sin(an),d.x*sin(an)+d.y*cos(an))/1.35;q.x*=i==1?-1.:1.;if(palm(q)<0.&&n2(q*60.+j)>.27)sm=1.;          /* 바닥을 짚은 손자국과, 끌려가며 남은 손가락 자국 */
          float fy=(d.y+.05)/(.34+.2*h1(j+5.)),fx=q.x/.075;if(fy>0.&&fy<1.&&abs(fx)<1.&&abs(fract(fx*2.)-.5)<.30*(1.-fy)+.06&&n2(vec2(fx*9.,y*7.))>.18+.35*fy)sm=1.;}if(sm+dr<.5)discard;b=sm>.5?.25+.6*smoothstep(.45,.8,st_):.8;e=.0;}
      else b=clamp(e/.16,0.,1.)*(.75+.25*n1(X*9.));
      vec2 q=vec2(X*3.2,y*1.5-t*.22),o=vec2(X*4.,1.5/k*9.-t*.5);float a=n2(q),h=n2(o),sp=0.;
      vec3 N=normalize(vec3((a-.5)*.05+(h-.5)*.07,(n2(q+9.)-.5)*.07+(n2(o+5.)-.5)*.13,1.)),D=reflect(vec3(X,y+1.9,-1.5),N);
      if(D.z>.05){float r=(cam.y+1.5)/D.z;vec2 G=Q.xy+D.xy*r;for(int i=0;i<5;i++)sp+=l[i]*exp(-pow(G.x/.46,2.)-pow((G.y-1.9-3.2*float(i))/1.7,2.));}
      float rim=step(.004,e)*step(e,.016)*step(.45,n1(X*9.+t*.4)*.6+.4*n1(X*31.));sp*=(.25+.75*smoothstep(.28,.60,h))*(.35+.65*smoothstep(.28,.60,n2(vec2(X*8.+t*.3,o.y*.6))));
      m=mix(vec3(1.,.16,.13),vec3(.86,.035,.03)*(.72+.45*a),b);c=vec3(.10,.001,.001)*L*(.5+a)*b+vec3(1.,.46,.40)*min(sp,1.2)*(in_?0.:.60*smoothstep(.16,.34,k))*b+vec3(.9,.18,.15)*rim*min(L+.1,1.)*.35;
      if(!in_){m*=mix(1.,.5,smoothstep(.45,.85,abs(X)/W));m.r*=mix(.42,1.,smoothstep(.17,.42,k));m=mix(vec3(.5,.49,.49),m,smoothstep(.105,.20,k));}          /* 먼 쪽은 복도의 어둠으로 이어짐 */
    }else if(kx>=k){                                                                              /* 벽: 줄기 · 튄 자국. 사이로 원래 벽이 보임 */
      if(v.x<=0.)discard;float sd=s.x>0.?0.:1.,u=y+sd*57.;vec2 r=max(run(u,z,.115,.50*smoothstep(.25,.62,n1(u*.8+2.))+.12,1.5,sd*31.),run(u+.05,z,.30,.42*smoothstep(.3,.6,n1(u*.8+2.))+.10,2.0,sd*17.+50.));
      vec2 ce=vec2(u*7.,z*7.),ci=floor(ce),cf=fract(ce)-.5;float hc=n2(vec2(u*.9,z*1.1+3.)),dot_=step(length(cf-.5*(vec2(h2(ci+3.),h2(ci+8.))-.5)),.03+.33*pow(h2(ci),3.)*smoothstep(.45,.8,hc))*step(.46,hc),
        big=smoothstep(.69,.71,fb(vec2(u*2.4,z*2.)));
      float q=max(r.x,max(dot_,big));if(q<.5)discard;b=clamp(.45+.5*n2(vec2(u*24.,z*2.))+.2*r.y,0.,1.);
      float wet=step(.80,n2(vec2(u*26.,z*2.2)))*r.x;m=mix(vec3(1.,.12,.10),vec3(.9,.035,.03),b);c=vec3(.20,.0015,.0013)*L+vec3(.8,.16,.12)*(wet*.10+r.y*.14)*min(L+.08,1.);
    }else discard;
    if(kx>k-.0001)L=L*1.7+.12;float G=in_?.5:.5+.36*smoothstep(.02,.85,L);                                                  /* 두 번째 곱하기: 등 밑은 새빨갛게, 먼 곳은 검붉게 */
    if(md<.5)gl_FragColor=vec4(in_?m*.5:m,1.);else if(md<1.5)gl_FragColor=vec4(G,.5,.5,1.);else{c=c/(1.+c*.6);gl_FragColor=vec4(pow(c,vec3(.4545))*.55,0.);}}`;
  /* 창: 유리 바깥을 타고 내려오는 피. 얇은 곳은 뒤의 복도와 등이 붉게 비치고 두꺼운 곳은 검붉음. w[] = (x, 위, 지금 손 자리, 지난 초) */
  const FW = `${HEAD}uniform vec4 v;uniform vec4 w[2];uniform float fl[2];uniform float gone[2];uniform float md;float fl2(int i){return i==0?gone[0]:gone[1];}
    void main(){vec2 s=at();float x=s.x,z=s.y+1.5,H=v.x,T=v.y;
      float g=n1(x*5.3+2.),f=n1(x*15.+5.),a=n1(x*41.),d=(1.-g)*1.15+(1.-f)*.75,q=max(0.,T-d),B=H-q*q*(.34+.5*f)-q*.10*(1.+a)-max(0.,T-2.1)*max(0.,T-2.1)*1.3,r=z-B;
      if(v.z>=0.){float R=H-(v.z*v.z*1.1+v.z*.5)*(.7+.6*f)+.3*a;if(z>R)discard;}
      if(r<0.)discard;float rid=n2(vec2(x*30.,z*.9+t*.7)),wid=n2(vec2(x*8.,z*.6+t*.35)),fin=n2(vec2(x*75.,z*1.6+t*1.1)),b=clamp(.05+.75*wid+.45*(rid-.4)+.6*smoothstep(.10,0.,r)+.25*smoothstep(1.7,.7,z),0.,1.);
      for(int i=0;i<2;i++){vec4 p=w[i];if(p.w<0.)continue;                                       /* 손이 닦고 내려간 자리: 손바닥과 손가락 넷의 줄 */
        float X=(x-p.x)*fl[i]-.03*sin((p.y-z)*5.),u=X/.10,hi=p.y+.10-.05*u*u+.02*n1(x*60.),lo=p.z-.02+.07*n1(x*45.+2.)-.03;if(abs(u)<1.&&z<hi&&z>lo){float cc=abs(fract((u+1.)*2.)-.5),fg=step(cc,.41-.12*n1(z*7.+float(i)*7.+floor((u+1.)*2.)*3.))*step(.2,n2(vec2(x*80.,z*4.)));
          float back=max(0.,p.w-.9)*.5*(.4+n1(x*50.+3.));if(fg>.5&&hi-z>back)discard;b=min(1.,b+.3*(1.-fg));}}
      for(int i=0;i<2;i++){vec4 p=w[i];if(p.w<0.||p.w>fl2(i))continue;float X=x-p.x-(z-p.z)*.10,j=step(abs(X),.052+.03*(p.z-z));if(z<p.z-.04)b=mix(b,1.,.75*j);}          /* 유리에 닿지 않은 팔은 피 너머 어두운 그림자로만 */
      float wet=step(.70,fin)*step(.5,rid),e=smoothstep(.035,0.,r),up=.45+.75*exp(-pow((z-1.95)/.75,2.));
      if(md<.5)gl_FragColor=vec4(mix(vec3(.95,.04,.03),vec3(.24,.006,.005),b)*(v.z>=0.?.55:1.),1.);
      else{vec3 c=mix(vec3(.23,.0025,.002),vec3(.022,.0002,.0002),b)*up*v.w+vec3(.42,.07,.055)*(wet*.10+e*.22)*up;gl_FragColor=vec4(pow(c,vec3(.4545)),0.);}}`;
  let P = null, Q = null, who = null;
  /** 이번 화면에서 쓸 자(stage.js 가 넘김): gl · prog · quad · use · W H CX CY 화면 · S 1m · cv 점 수 · SS · top 천장 */
  function ready(o) { if (who !== o.gl) { who = o.gl; P = o.prog(VS, FS); Q = o.prog(VS, FW); } }
  function base(o, p, box) { const g = o.gl, u = p.u; o.use(p, o.quad); g.uniform4fv(u.r, box); const ex = o.W / (o.cw * o.SS), ey = o.H / (o.ch * o.SS); g.uniform2f(u.dt, 3 * ex, 3 * ey); g.uniform4f(u.scr, o.CX + st.sx * o.S, o.H - o.CY + (o.EH + st.sy) * o.S, o.S, o.up || 0); g.uniform1f(u.t, o.t); }
  function hall(o, inside) {
    const F = st.flood; if (!F || inside && !(F.pool > 1)) return; if (o.m) F.went = 1; else if (F.went && !inside) return; ready(o); base(o, P, inside ? [-1, -1, 1, 1] : o.rect(-o.hw, 0, o.hw, o.top)); const g = o.gl, u = P.u;
    g.uniform4f(u.cam, o.wall, (2.6 - o.EH) * o.ky, o.ky, o.KX); g.uniform4f(u.v, F.walls || 0, inside ? F.pool : F.floor || 0, inside ? 1 : 0, o.cab); g.uniform1f(u.hw, o.hw / o.KX); g.uniform1f(u.op, st.door * o.hw); g.uniform1fv(u.l, st.light.slice(0, 5)); paint(g, u, true);
  }
  const paint = (g, u, two) => { g.uniform1f(u.md, 0); g.blendFunc(g.DST_COLOR, g.SRC_COLOR); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); if (two) { g.uniform1f(u.md, 1); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); } g.uniform1f(u.md, two ? 2 : 1); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); };
  function sheet(o) {
    const F = st.sheet; if (!F) return; ready(o); base(o, Q, o.rect(-o.hw, 0, o.hw, o.top)); const g = o.gl, u = Q.u, w = [], f = [], o2 = [];
    for (let i = 0; i < 2; i++) { const p = F.wipe && F.wipe[i], e = p ? o.t - p.t : -1; w.push(...(e >= 0 ? [p.x, p.z0, down(p, e), e] : [0, 0, 0, -1])); f.push(p && p.flip ? -1 : 1); o2.push(p ? .67 + p.d : 0); }
    g.uniform4f(u.v, o.top, o.t - F.t, F.rinse != null ? Math.max(0, o.t - F.rinse) : -1, F.lit == null ? 1 : F.lit); g.uniform4fv(u.w, w); g.uniform1fv(u.fl, f); g.uniform1fv(u.gone, o2); paint(g, u);
  }
  /** 손이 e 초 뒤에 내려가 있는 높이: 닿은 채 버티다가 미끄러짐 */
  const down = (p, e) => { const q = Math.max(0, Math.min(1, (e - .42) / p.d)); return p.z0 - (p.z0 - p.z1) * q * q * (3 - 2 * q); };
  /** 유리 바깥의 손(stage.js 의 유리 층). 붉은 막 뒤에 있음 */
  const hands = (t) => (st.sheet && st.sheet.wipe || []).flatMap((p) => { const e = t - p.t; if (e < -.05 || e > .42 + p.d + .25) return []; const F = Math.min(1, S.KX * .72), w = .25, h = w * 640 / 451; return [{ n: "bpalm", x: p.x / S.KX, z: 1.4 + (down(p, Math.max(0, e)) - h * .6 - 1.4) / F, w: w / F, h: h / F, k: 1.1, a: 1 }]; });

  /** 피 묻은 손바닥: 있는 유리 손바닥 그림(fx.js 의 palm)을 물들임. 유리에 눌린 살만 창백하게 남음 */
  function looks() {
    const I = S.img("palm"), c = document.createElement("canvas"); c.width = I.width; c.height = I.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(I, 0, 0); const D = g.getImageData(0, 0, c.width, c.height), d = D.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const x = i / 4 % c.width, y = i / 4 / c.width | 0; if (y > 505 + 26 * Math.sin(x * .03 + 1) + 12 * Math.sin(x * .11) - Math.pow((x - 235) / 14, 2)) { d[i + 3] = 0; continue; } const l = (d[i] + d[i + 1] + d[i + 2]) / 765, n = .5 + .25 * Math.sin(x * .031 + Math.sin(y * .017) * 2) + .25 * Math.sin(y * .023 + x * .011), q = l > .42 + .3 * n ? .25 : 1; d[i] = 255 * l * (.72 - .1 * q); d[i + 1] = 255 * l * (.6 * (1 - q) + .05); d[i + 2] = 255 * l * (.54 * (1 - q) + .04); }
    g.putImageData(D, 0, 0); S.put("bpalm", c);
  }

  /* ---------- 장면 ---------- */
  let G = null; const live = (me) => G.g === me && !me.over;
  const snd = (k, n) => G.A.flood && G.A.flood(k, n);
  /** 등이 나갔다 들어오는 사이에 바꿈 */
  async function blackout(me, s, f) { G.dim(true); G.A.cut && G.A.cut(s + .2); await G.wait(G.calm ? .5 : s); if (G.g !== me) return false; f(); G.dim(false); return !me.over; }
  async function soak() {
    const me = G.g; if (await G.shutIn(1.3)) return; if (!live(me)) return;
    if (!await blackout(me, .16, () => { st.flood = { walls: G.soft ? 0 : 1, floor: G.soft ? .5 : 0 }; snd("soak", 0); })) return; await G.wait(.62); if (G.g !== me) return;
    if (!await blackout(me, .16, () => { st.flood = null; })) return; if (await G.shutIn(1.35)) return; if (!live(me)) return;
    if (!await blackout(me, .3, () => { st.flood = { walls: G.soft ? 0 : 1, floor: .42 }; snd("soak", 1); })) return; const t0 = G.clock;
    await G.until(() => { const F = st.flood, u = G.clock - t0; if (G.g !== me || !F) return true; F.floor = .42 + .15 * u * u + .09 * u; F.pool = F.floor; F.pool = Math.min(1.1, 1 + (F.floor - 1) * .7); return st.door <= 0 || u > 2.3; });
    if (G.g !== me) return; if (st.door > 0) { await blackout(me, .3, () => { st.flood = null; }); } else drain(me);
  }
  async function creep() {
    const me = G.g; if (await G.shutIn(.9)) return; if (!live(me)) return; const t0 = G.clock; st.flood = { walls: 0, floor: .12 }; snd("creep"); let met = false;
    /* 밀려오다 머뭇거리기를 되풀이함. 멀리서는 안 보이다가 가운데 등 밑에서 드러남 */
    await G.until(() => { const F = st.flood, u = G.clock - t0; if (G.g !== me || !F) return true; const q = u / 5.6, f = .13 + 1.02 * Math.pow(q, 1.55) + .012 * Math.sin(u * 2.6); F.floor = f; if (f > .97) { F.pool = Math.max(F.pool || 0, 1 + Math.min(.105, (f - .97) * .62)); if (!met) { met = true; snd("sill"); navigator.vibrate && navigator.vibrate(30); } } return st.door <= 0 && (!met || F.pool >= 1.1) || u > 9; });
    if (G.g === me) drain(me);
  }
  /** 내려가기 시작하면 문턱 틈으로 빠짐 */
  async function drain(me) { await G.until(() => st.move || G.g !== me); if (!st.flood) return; G.until(() => st.flood && st.flood.went && !st.move || !st.flood).then(() => { if (st.flood) st.flood = null; }); await G.wait(.5); const p = st.flood && st.flood.pool || 0, t0 = G.clock; await G.until(() => { const F = st.flood; if (!F) return true; F.pool = p - (G.clock - t0) * .05; return F.pool <= 1 || G.g !== me; }); }
  /** 문이 닫힌 뒤 */
  async function pane() {
    const me = G.g; me.pane = true; await G.wait(.7); if (!live(me)) return; const t0 = G.clock, KX = S.KX, x = EV.fx.win().x * KX; st.sheet = { t: t0, lit: 1.05, wipe: [] }; snd("sheet");
    await G.wait(G.soft ? 3.4 : 3.05); if (!live(me)) return;
    if (!G.soft) for (const p of [{ x: -x + .02, z0: 1.92, z1: 1.12, d: 1.0 }, { x: x - .03, z0: 1.74, z1: .98, d: .8, flip: 1 }]) { p.t = G.clock; st.sheet.wipe.push(p); EV.door.hit(G.clock, .3, { x: Math.sign(p.x) }); G.A.palm ? G.A.palm() : G.A.slam && G.A.slam(1, .4, "slide"); navigator.vibrate && navigator.vibrate(40); await G.wait(.62); if (!live(me)) return; }
    await G.wait(1.5); if (G.g !== me || !st.sheet) return; G.wait(1.1).then(() => { if (st.sheet) st.sheet.rinse = G.clock; }); G.wait(4.2).then(() => { st.sheet = null; });
  }
  const clear = () => { st.flood = st.sheet = null; };
  const STAY = { soak: 6.8, creep: 7.6 };          // 닫지 않으면 이만큼 열려 있음(초)
  return { STAY, looks, hall, sheet, hands, soak, creep, pane, clear, bind: (o) => { G = o; } };
})();
