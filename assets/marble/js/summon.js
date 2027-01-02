/**
 * CREW MARBLE — 캡슐을 뽑는 장면(용원): 어둠 속 조명 아래 캡슐이 떨리며 틈으로 등급 색 빛이 새고 → 숨을 한 번 고르고 → 터지며 그림이 튀어나오고 → 이름이 붓이 지나가듯 써짐(사용자 2027-01-01 「세련되게 해보자」). 모양은 css/summon.css
 *   CM.summon({ id, who 누구, cut 캡슐 장면 건너뛰기, snd, rate }) → 끝나거나 누르면 풀리는 약속
 *   인물은 그리지 않음(사용자 2027-01-01 「캐릭터를 따라 그리지 못하잖아」). 어둠 · 캡슐 · 빛은 셰이더(strike.js 의 glow)로 그리고 원작의 무늬 · 기술 이름은 쓰지 않음. WebGL 이 없으면 그림과 글자만
 *   휴대폰 발열: 캔버스 한 장 · 해상도 1.25배까지 · 끝나면 그리기를 멈춤
 */
(function (root) {
  const CM = root.CM, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), out = (u) => 1 - (1 - clamp(u)) ** 3;
  // 캡슐마다: [속성(MODE 에서 남는 기운), 색, 소리]
  const FX = { // 색은 사용자가 시킨 캐릭터 조사(2027-01-01)의 대표 색
    scooter: ["zap", "#ffd92e", "zap"], top: ["wind", "#3fbf83", "wind"], yoyo: ["mist", "#a9ddd6", "wind"], balloon: ["wave", "#2f86d8", "waves"], ttakji: ["claw", "#8fa6cc", "hit"], hand: ["ribbon", "#f58ab5", "fly"], umbrella: ["ring", "#4f97e0", "waves"], lock: ["flame", "#f0679f", "fly"], horn: ["boom", "#ff6a86", "firework"], block: ["rock", "#c6b79c", "slam"], dash: ["flame", "#f4511e", "fly"], toxin: ["petal", "#9b7fe0", "good"], twice: ["petal", "#f6a6c6", "good"], slip: ["ribbon", "#b9a3e3", "fly"], mirror: ["root", "#8fb05a", "guard"], home: ["wave", "#4fa6e6", "waves"], cure: ["petal", "#e8476e", "cure"], bookmark: ["petal", "#a98be6", "good"], vbreak: ["shock", "#f26a9b", "slam"], vcool: ["ice", "#9fdcf2", "zap"], castle: ["doors", "#e0903f", "slam"], vswap: ["doors", "#c26a8f", "hit"], vweb: ["web", "#e6e2f5", "fly"], vhalf: ["thorn", "#b5162f", "slam"], vsleep: ["mist", "#7a72d0", "wind"], vleech: ["claw", "#7fb04a", "hit"], vban: ["ribbon", "#f08ab8", "fly"], vrain: ["four", "#e2483d", "zap"], vwipe: ["crescent", "#8a4fd0", "slam"],
  };
  /* ---------- 그림: 셰이더 한 장(어둠 · 조명 · 캡슐 · 새는 빛 · 폭발 · 남는 기운) ---------- */
  // C 캡슐 자리, P 그림 자리, W 캡슐 반지름, T 초, U 모으기 0~1, B 숨 고르기, V 등급 색으로 바뀐 만큼, H 열린 뒤 초(-1 = 아직), G 세기, M 등급(0 보통 · 1 황금 · 2 검은 · 3 빌런), Z 속성(0 빛살 · 1 번개 · 2 물 · 안개 · 3 불 · 4 꽃잎 · 5 달 · 6 네 빛 · 7 고요한 물결 · 8 회오리 · 9 실), c 속성 색, t 등급 색, e 처음 캡슐 색
  const FSH = `uniform vec2 R,C,P;uniform float K,W,T,U,B,V,H,G,M,Z,Y;uniform vec3 c,t,e;
  vec3 O=vec3(0);void add(vec3 k,float a){O+=k*a;}void over(vec3 k,float a){O=mix(O,k,clamp(a,0.,1.));}
  float zig(float x,float s){float i=floor(x);return mix(h(i+s*31.),h(i+1.+s*31.),fract(x))-.5;}
  vec4 cap(vec2 p){vec2 q=(p-C)/W;float a=Y;q=mat2(cos(a),-sin(a),sin(a),cos(a))*q;float r=length(q);if(r>1.04)return vec4(0);vec2 w=(p-C)/W;vec3 n=vec3(w,sqrt(max(0.,1.-dot(w,w))));
   float m=smoothstep(.06,-.06,q.x+1.15-V*2.5),up=smoothstep(.012,-.012,q.y);vec3 a0=mix(e,vec3(.9,.94,1.),up),a1=M<.5?mix(c*.9,vec3(.9,.94,1.),up):M<1.5?mix(vec3(1.,.56,.06),vec3(1.,.8,.34),up):M<2.5?mix(vec3(.5,.015,.04),vec3(.05,.04,.06),up):mix(vec3(.28,.07,.5),vec3(.1,.05,.17),up),al=mix(a0,a1,m);
   vec3 l=normalize(vec3(-.3,-.85,.5)),rf=reflect(vec3(0,0,-1.),n);float df=pow(clamp(dot(n,l)*.5+.5,0.,1.),2.4),sp=pow(max(dot(rf,l),0.),70.),bx=smoothstep(.48,.56,-rf.y)*smoothstep(.93,.84,-rf.y)*smoothstep(.62,.5,abs(rf.x+.12)),lo=smoothstep(.5,.75,rf.y)*smoothstep(.98,.8,rf.y),fr=pow(1.-n.z,3.2);
   vec3 k=al*(.07+1.05*df)+vec3(1.)*(sp*1.1+bx*(.42+.2*up))+al*lo*.28+mix(vec3(.45,.6,1.),t,U)*fr*(.55+.9*U);
   float g=abs(q.y);k=mix(k,mix(vec3(.75,.8,.9),t,m*.6)*(.25+.9*df+bx),smoothstep(.1,.085,g)*.85);k*=1.-.85*smoothstep(.035,.018,g);
   float gl=U*(1.-.55*B);k+=t*exp(-g*(34.-24.*U))*gl*2.2+vec3(1.)*smoothstep(.035*U+.004,0.,g)*gl*1.6;float cr=vor(q*2.3+3.);k+=mix(t,vec3(1.),.5)*smoothstep(.075,.0,cr)*smoothstep(.55,1.,U)*gl*1.8;k+=t*exp(-pow((q.x+1.15-V*2.5)*5.,2.))*step(.01,V)*step(V,.99)*2.2;
   return vec4(k,smoothstep(1.015,.985,r));}
  void main(){vec2 p=vec2(gl_FragCoord.x,R.y*K-gl_FragCoord.y)/K;float vg=length((p/R-.5)*vec2(1.1,1.2)),E=H<0.?0.:1.;O=mix(vec3(.018,.024,.05),vec3(.002,.003,.008),smoothstep(.1,.75,vg));add(t,.05*smoothstep(.7,.1,vg)*(H<0.?U*.5:1.));
   if(H<0.){float y=p.y+R.y*.3,d=abs(p.x-C.x)/(W*.35+y*.36),dust=.55+.7*fbm(vec2(p.x/W*1.3,p.y/W*.7-T*.25)),on=smoothstep(0.,.25,T)*(1.-.6*B);add(mix(vec3(.62,.74,1.),t,U*.5),pow(clamp(1.-d,0.,1.),1.5)*.3*dust*on*smoothstep(C.y+W*2.,C.y,p.y));
    vec2 F=vec2(C.x,C.y+W*1.42);float f=length((p-F)/vec2(W*2.5,W*.44));add(mix(vec3(.5,.62,.9),t,U*.7),exp(-f*f*1.6)*.42*on);over(vec3(0),exp(-pow(length((p-F+vec2(0.,W*.04))/vec2(W*.8,W*.16)),2.)*1.5)*.75);
    vec4 m=cap(vec2(p.x,2.*(C.y+W*1.26)-p.y));add(m.rgb,m.a*.16*smoothstep(C.y+W*2.1,C.y+W*1.2,p.y)*step(C.y+W*1.3,p.y));
    vec2 v=p-C;float r=length(v)/W,a=atan(v.y,v.x)-Y;vec2 o=v/max(length(v),.001);float ry=pow(vn(o*5.5+T*1.1),2.2)*1.5+pow(vn(o*13.-T*1.7),3.);ry*=.22+pow(abs(cos(a)),5.)*1.5;add(mix(t,vec3(1.),.25),ry*U*U*(1.-.85*B)*exp(-max(r-1.,0.)*(1.5-.95*U))*smoothstep(.9,1.05,r)*1.25*G);add(t,exp(-max(r-.9,0.)*2.2)*U*(.5-.3*B));
    vec4 k=cap(p);over(k.rgb,k.a);}
   else{float mv=1.-pow(1.-clamp(H/.3,0.,1.),3.);vec2 Q=mix(C,P,mv),v=p-Q,o=v/max(length(v),.001);float r=length(v)/W,f=exp(-H*6.),side=mix(1.,.34,smoothstep(.42,.6,p.x/R.x)*mv),live=.82+.18*sin(T*2.1);
    float ry=vn(o*4.+T*.16)*vn(o*10.-T*.11)*2.3;ry=pow(smoothstep(.2,1.25,ry),1.4);add(mix(t,vec3(1.),.12),ry*exp(-r*.27)*(.55*G+.25)*side*live*(1.+2.*f));add(t,exp(-r*r*.16)*.36*G*live);add(mix(c,vec3(1.),.3),exp(-r*r*.55)*.3);
    vec2 w=p/W;float sm=Z>2.5&&Z<3.5?fbm(vec2(w.x*1.1+fbm(w*.9-vec2(0.,T))*1.2,w.y*.75+T*1.5)):Z>1.5&&Z<2.5?fbm(vec2(w.x*.5-T*.55,w.y*1.5+.7*sin(w.x*.7+T))+fbm(w*.8)*.9):fbm(w*.55+vec2(T*.12,-T*.2));float low=smoothstep(R.y*.35,R.y,p.y);
    if(Z>2.5&&Z<3.5){float fl=smoothstep(.42,.72,sm+low*.34-.12);add(mix(c,vec3(1.,.85,.4),smoothstep(.62,.95,sm+low*.2)),fl*low*.85*side);}else if(Z>1.5&&Z<2.5){float b=smoothstep(.07,.0,abs(sm-.5))+smoothstep(.05,.0,abs(sm-.62))*.6;add(c,(smoothstep(.45,.8,sm)*.34+b*.3)*side*(.35+low));}else add(mix(t,c,.5),smoothstep(.45,.85,sm)*.2*side*(.4+low));
    if(Z>.5&&Z<1.5){float fq=floor(T*18.);for(int i=0;i<4;i++){float k=float(i),s=fq+k*17.,x=Q.x+(k-1.5)*W*1.1+zig(p.y/W*1.15,s)*W*1.5+zig(p.y/W*3.4,s+4.)*W*.5,d=abs(p.x-x)/W,nn=step(.58-.45*f,h(s*1.3+2.));add(vec3(1.,.72,.15),exp(-d*9.)*nn*.55*side);over(vec3(1.,.97,.8),smoothstep(.035,.012,d)*nn*side);}}
    if(Z>3.5&&Z<5.5){for(int i=0;i<16;i++){float k=float(i),q=fract(T*(.1+.12*h(k))+h(k+5.)),s=W*(Z<4.5?.1+.22*h(k+3.)*h(k+8.):.2+.75*h(k+3.)*h(k+8.)),an=T*(h(k+2.)-.5)*4.+k*2.;vec2 o=vec2(mod(h(k+11.)*R.x+q*R.x*.5+sin(T*1.4+k)*W*.5,R.x*1.1)-W*.3,R.y*(Z<4.5?-.1+q*1.2:1.1-q*1.2)),d=p-o;d=mat2(cos(an),-sin(an),sin(an),cos(an))*d/s;vec3 m=mix(c,vec3(1.),.35*h(k+1.));float f;if(Z<4.5){d.y*=1.5/max(.3,abs(sin(T*2.+k)));f=1.-length(d)-max(0.,d.x-.72)*1.5*step(abs(d.y),.3);}else{f=min(1.-length(d),length(d+vec2(.4,0.))-.94)*5.;m=mod(k,3.)<.5?vec3(1.,.86,.46):mod(k,3.)<1.5?vec3(.42,.58,1.):c;m=mix(m,vec3(1.),.35);}float al=sin(q*3.14)*side;over(m,smoothstep(0.,.12,f)*al);add(m,smoothstep(.0,.5,f)*.3*al);}}
    if(Z>5.5&&Z<6.5){for(int i=0;i<4;i++){float k=float(i),an=k*1.5708+T*1.5;vec3 m=i==0?vec3(1.,.22,.18):i==1?vec3(.2,.85,.4):i==2?vec3(.25,.5,1.):vec3(1.,.8,.2);for(int j=0;j<7;j++){float g=float(j),a2=an-g*.13;vec2 o=Q+vec2(cos(a2)*3.,sin(a2)*1.35)*W*(1.+f*-.9);float d=length(p-o)/(W*.42*(1.-g/8.));add(m,exp(-d*d*1.5)*.5*side);if(j==0)over(mix(m,vec3(1.),.75),smoothstep(.6,.3,d)*side);}}}
    if(Z>6.5&&Z<7.5){vec2 g=(p-vec2(Q.x,R.y*.86))/W;g.y/=.3;float d=length(g),rp=sin(d*2.2-H*3.4)*exp(-d*.13)*smoothstep(H*5.+.5,H*5.-1.5,d);over(c*.28,smoothstep(.0,.5,(p.y-R.y*.6)/R.y)*.6);add(mix(c,vec3(1.),.45),smoothstep(.55,.9,rp)*.55*side*smoothstep(R.y*.55,R.y*.8,p.y));}
    if(Z>7.5&&Z<8.5){vec2 g=v/W;g.y*=1.3;float d=length(g),n=fbm(vec2(atan(g.y,g.x)*1.9+d*1.5-T*3.4,d*1.1-T*.7)),n1=fbm(vec2((atan(-g.y,-g.x)+3.14159)*1.9+d*1.5-T*3.4,d*1.1-T*.7)),wm=smoothstep(.0,.5,abs(abs(atan(g.y,g.x))-3.14159));n=mix(n1,n,wm);add(c,smoothstep(.45,.7,n)*.8*smoothstep(.8,2.,d)*exp(-d*.16)*side);add(vec3(1.),smoothstep(.66,.78,n)*.5*smoothstep(1.,2.,d)*exp(-d*.2)*side);}
    if(Z>8.5){for(int i=0;i<13;i++){float k=float(i),a2=k*.4833+h(k)*.3;vec2 D2=vec2(cos(a2),sin(a2));float x=dot(v,D2)/W,y=dot(v,vec2(-D2.y,D2.x))/W-sin(x*.5+k+T*.9)*.28*exp(-H*.8);float d=abs(y);vec3 m=mix(vec3(1.),vec3(1.,.25,.36),smoothstep(.5,1.,H));add(m,(smoothstep(.05,.015,d)*.75+exp(-d*12.)*.22)*side*smoothstep(8.,1.,abs(x)));}}
    vec2 v0=p-C;float r0=length(v0)/W;add(mix(t,vec3(1.),.6),exp(-r0*(.25+H*9.))*1.7*exp(-H*11.));over(mix(t,vec3(1.),.25),spikes(v0,26.,W*7.*(1.-exp(-H*24.)),3.,.34)*smoothstep(.24,.05,H)*.9);over(vec3(1.),spikes(v0,26.,W*5.*(1.-exp(-H*24.)),3.,.2)*smoothstep(.2,.05,H));
    for(int i=0;i<2;i++){float k=float(i),hh=H-k*.09,rr=(6.5+k)*(1.-exp(-hh*4.5)),b=abs(r0-rr)/(.55*exp(-hh*3.)+.02)+fbm(v0/max(length(v0),.001)*3.+hh*3.)*1.3-.4;if(hh>0.&&(i==0||G>.8))add(mix(t,vec3(1.),.35),smoothstep(1.,.3,b)*smoothstep(.75,.15,hh));}}
   for(int i=0;i<22;i++){float k=float(i),q=fract(T*(.1+.13*h(k))+h(k+5.)),x=h(k+11.)*R.x+sin(T*1.3+k)*W*.25,y=R.y*(1.06-q*1.15),s=W*(.012+.03*h(k+3.))*(H<0.?.6:1.);float d=length(p-vec2(x,y));add(mix(t,vec3(1.),.5),(smoothstep(s,s*.4,d)+.35*exp(-d/(s*2.4)))*sin(q*3.14)*(H<0.?.28:.85));}
   if(M>1.5)O=mix(O,O*vec3(1.05,.82,.9),.6);O+=(h(gl_FragCoord.xy+T)-.5)*.012;gl_FragColor=vec4(O,1.);}`;
  const MODE = { zap: 1, mist: 2, wave: 2, ribbon: 2, flame: 3, boom: 3, thorn: 3, petal: 4, crescent: 5, four: 6, ring: 7, wind: 8, web: 9 }, rgb = (k) => [1, 3, 5].map((i) => parseInt(k.slice(i, i + 2), 16) / 255);
  let G = null, quit = null; const gpu = () => { if (G && !G.gl.isContextLost()) return G; G = CM.glow ? CM.glow(FSH) : null; return G; };
  function summon(o) {
    if (quit) quit(); const SL = CM.stall, id = o.id, bad = SL.evil(id), gold = SL.gold(id), dark = SL.dark(id), big = gold || dark, [kind, c, cue] = FX[id], it = SL.ITEMS[id], [name, say] = SL.HERO[id], rate = o.rate || 1, still = root.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const A = o.cut || still ? 0 : big ? 1050 : 700, T = A + (o.cut ? 2800 : 3800) + (big ? 500 : 0), snd = o.snd || (() => {}), esc = CM.cards.esc, el = document.createElement("div"), tier = gold ? "#ffc24a" : dark ? "#ff2438" : bad ? "#a65cff" : c; // A 터짐 · T 끝. 이름과 능력을 다 읽을 만큼(사용자 2027-01-02 「보여주는 시간 조금 더 늘리자. 너무 훅간다」), 누르면 바로 넘어감
    el.className = `sm${bad ? " is-bad" : ""}${gold ? " is-gold" : ""}${dark ? " is-dark" : ""}${big ? " is-big" : ""}${still ? " is-still" : ""}`; el.style.cssText = `--t:${tier};--k:${1 / rate}`; el.setAttribute("role", "status");
    el.innerHTML = `${A ? `<div class="sm__orb"><i></i><i></i></div>` : ""}<img class="sm__i" src="${SL.art(id)}" alt=""><div class="sm__t"><small>${dark ? "검은 캡슐 · 빌런" : bad ? "빌런" : gold ? "황금 캡슐" : "캡슐"}${o.who ? ` · ${esc(o.who)}` : ""}</small><strong style="--n:${name.length}" aria-label="${name}">${[...name].map((x, i) => `<i style="--i:${i}">${x}</i>`).join("")}</strong><em>${say}</em><p>${it[1]}</p></div>`;
    const g = still ? null : gpu(); if (g) { g.cv.className = "sm__c"; el.prepend(g.cv); } document.body.append(el);
    const shell = el.querySelector(".sm__orb"); if (shell) shell.style.setProperty("--o", `url(${new URL(SL.orb(id), document.baseURI)})`); // 캐릭터마다 다른 캡슐 그림. 가운데 틈에서 빛이 새다가 위아래로 갈라짐
    const k = Math.min(1.25, root.devicePixelRatio || 1), w = el.clientWidth, h = el.clientHeight, W = Math.min(h * .21, w * .3); if (g) { g.cv.width = w * k; g.cv.height = h * k; g.gl.viewport(0, 0, w * k, h * k); }
    return new Promise((done) => {
      const t0 = performance.now(), heard = {}, cueAt = (t, n, v, p) => { if (now >= t && !heard[t + n]) { heard[t + n] = 1; snd(n, v, p); } }; let now = 0, over = false;
      const end = () => { if (over) return; over = true; quit = null; el.classList.add("is-off"); setTimeout(() => el.remove(), 180); done(); }; quit = end; el.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); end(); });
      (function frame() {
        if (over) return; now = (performance.now() - t0) * rate; if (now >= T) return end(); if (now >= A && !heard.open) { heard.open = 1; el.classList.add("is-open"); }
        if (A) { cueAt(0, bad ? "omen" : "press", .5); cueAt(A * .4, big ? (dark ? "slam" : "gold") : "press", .5, big ? 1 : 1.2); cueAt(A - 20, "pop", .7); } if (now >= A) cueAt(A, cue, .6);
        if (g) { const u = A ? clamp(now / (A * .84)) : 1, b = A ? clamp((now / A - .84) / .08) : 0, tr = clamp((now / A - .34) / .26), sh = u * u * (1 - b), X = g.gl, V = g.U, f = (n, v) => X.uniform1f(V[n], v), v3 = (n, s) => X.uniform3f(V[n], ...rgb(s)), dx = Math.sin(now / 17) * sh * W * .07 + Math.sin(now / 9.3) * sh * W * .03, size = W * (A ? 1 + .06 * u - .09 * b : 1); // 떨림이 커지다가 숨을 한 번 고르고 터짐
          X.clearColor(0, 0, 0, 0); X.clear(X.COLOR_BUFFER_BIT); X.uniform2f(V.R, w, h); X.uniform2f(V.C, w / 2 + dx, h * .47 - Math.abs(Math.sin(now / 130)) * sh * W * .05); X.uniform2f(V.P, w * .27, h * .5); f("K", k); f("W", size); if (shell && now < A) { shell.style.cssText += `;width:${size * 2}px;left:${w / 2 + dx}px;top:${h * .47 - Math.abs(Math.sin(now / 130)) * sh * W * .05}px;rotate:${Math.sin(now / 47) * .16 * sh}rad;--u:${u * (1 - b)}`; } f("T", now / 1000); f("U", out(u * .9) * u); f("B", b); f("V", tr); f("H", now >= A ? (now - A) / 1000 : -1); f("G", big ? 1 : .6); f("M", gold ? 1 : dark ? 2 : bad ? 3 : 0); f("Z", MODE[kind] || 0); f("Y", Math.sin(now / 47) * .16 * sh); v3("c", c); v3("t", tier); v3("e", it[2]); X.drawArrays(X.TRIANGLES, 0, 3);
          if (big && now >= A && now < A + 420) { const z = 9 * Math.exp(-(now - A) / 90); el.style.translate = `${Math.sin(now / 11) * z}px ${Math.cos(now / 13) * z}px`; } else el.style.translate = ""; }
        requestAnimationFrame(frame);
      })();
    });
  }
  // 그림이 늦게 뜨지 않게: 뽑기 기계가 열릴 때 한 번 미리 받아 둠
  let got = false; const warm = () => { if (got) return; got = true; CM.stall.ART.forEach((id) => { new Image().src = CM.stall.art(id); new Image().src = CM.stall.orb(id); }); CM.strike.warm(); setTimeout(gpu, 300); };
  CM.summon = summon; CM.summonWarm = warm; CM.summonFx = FX;
})(globalThis);
