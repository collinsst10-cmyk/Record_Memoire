/* 마지 일상은 공통 추억 ID를 사용하고 나머지 기록은 비공개 보관한다. */
JJ.views.maji = (() => {
  const esc = JJ.esc;
  const tabs = {home:"홈",album:"앨범",diary:"일상 기록",health:"건강 기록",life:"생활 관리",schedule:"일정"};
  const names = {profile:"프로필",diary:"일상 기록",weight:"체중",visit:"병원 방문",vaccine:"예방접종·구충",observation:"건강 관찰",product:"생활 기록"};
  const fields = {
    profile:"name birth joined breed sex neutered personality likes notes",
    diary:"date title category notes", weight:"date weight notes",
    visit:"date clinic reason treatment prescription cost next notes",
    vaccine:"date title next notes", observation:"date appetite water stool activity grooming symptoms notes",
    product:"date title category price notes"
  };
  const labels = {name:"이름",birth:"생년월일",joined:"가족이 된 날",breed:"품종",sex:"성별",neutered:"중성화 여부",personality:"성격 및 특징",likes:"좋아하는 것",notes:"메모",date:"기록 날짜",title:"이름 또는 제목",category:"분류",weight:"체중 (kg)",clinic:"병원명",reason:"방문 이유",treatment:"진료 내용",prescription:"처방 및 치료",cost:"진료 비용 (원)",next:"다음 예정일",appetite:"식욕",water:"음수량 변화",stool:"배변 상태",activity:"활동량",grooming:"그루밍",symptoms:"기타 증상",price:"가격 (원)"};
  const choices = {sex:["암컷","수컷"],neutered:["예","아니요"],diary:["평범한 하루","귀여운 순간","새로운 행동","특별한 날","놀이","성장 기록","기타"],product:["사료","간식","모래","장난감","생활용품","좋아하는 제품","주의할 제품","구매·교체"]};
  let records = [], previewFiles = new Map();
  const stories = () => JJ.store.memories().filter(x=>x.kind==="diary");
  const all = () => [...records,...stories()].sort((a,b)=>(b.date||"").localeCompare(a.date||""));
  const profile = () => records.find(x=>x.kind==="profile") || {id:"maji-profile",kind:"profile",files:[]};
  const today = () => JJ.anniv.todayISO();
  const title = r => r.title || r.clinic || (r.kind==="weight" ? r.weight+" kg" : names[r.kind]);
  const link = (tab,label) => `<a href="#/maji/${tab}">${esc(label)}</a>`;
  const add = k => `<button class="btn btn--secondary" data-add="${k}">＋ ${names[k]} ${k==="profile"?"편집":"추가"}</button>`;
  const photo = (f,full=false) => f ? `<img alt="${esc(f.caption || f.name || "마지 사진")}" ${previewFiles.has(f.id)?'src="'+esc(previewFiles.get(f.id))+'"':'data-drive-id="'+esc(f.id)+'"'} loading="${full?"eager":"lazy"}">` : "";
  const imageFile = f=>f.type.startsWith("image/");
  const gallery = (limit=Infinity) => {
    const items = stories().flatMap(r=>(r.files||[]).map(f=>({r,f}))).filter(x=>x.f.type!=="application/pdf").slice(0,limit);
    return items.length ? '<div class="mj-gallery">'+items.map(({r,f})=>`<button data-media="${esc(f.id)}" data-owner="${esc(r.id)}">${imageFile(f)?photo(f):"▷ 영상"}<span>${esc(f.caption || r.title)}</span></button>`).join("")+'</div>' : "<p>아직 등록된 사진이 없어요.</p>";
  };
  const rows = list => list.length ? list.map(r=>`<button class="mj-row" data-record="${esc(r.id)}"><small>${esc(r.date)} · ${esc(r.category || names[r.kind])}</small><strong>${esc(title(r))}</strong></button>`).join("") : "<p>아직 등록된 기록이 없어요.</p>";
  const events = () => JJ.events.all().filter(e=>e.id.startsWith("maji-"));
  const agenda = list => list.length ? list.map(e=>`<a class="mj-row" href="#/schedule?day=${esc(e.date)}&at=${esc(e.date)}&event=${esc(e.id)}"><small>${esc(e.date)} · ${esc([e.petCategory,JJ.events.timeLabel(e)].filter(Boolean).join(" · "))}</small>${esc(e.title)}</a>`).join("") : "<p>등록된 일정이 없어요.</p>";
  function chart(list) {
    if(list.length<2)return "";
    const ordered=list.slice().reverse(), day=r=>Date.parse(r.date+"T00:00:00Z"), t=day(ordered[0]);
    const span=day(ordered.at(-1))-t, values=ordered.map(r=>Number(r.weight)), min=Math.min(...values), max=Math.max(...values);
    const points=ordered.map((r,i)=>[10+(span?(day(r)-t)/span:i/(ordered.length-1))*280,72-(values[i]-min)/(max-min || 1)*58]);
    return `<figure><figcaption>체중 변화 · ${min}–${max} kg</figcaption><svg viewBox="0 0 300 84" role="img" aria-label="날짜순 체중 변화"><polyline points="${points.map(p=>p.join(",")).join(" ")}" fill="none" stroke="currentColor" stroke-width="2"/>${points.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="currentColor"/>`).join("")}</svg><small>${esc(ordered[0].date)} – ${esc(ordered.at(-1).date)}</small></figure>`;
  }
  function content(tab,selectedDay) {
    const p=profile(), list=all(), weight=list.filter(x=>x.kind==="weight"), visit=list.find(x=>x.kind==="visit");
    if(tab==="album")return '<button class="btn btn--secondary" data-add="diary">＋ 사진·영상 등록</button>'+gallery();
    if(tab==="diary")return add("diary")+rows(stories());
    if(tab==="life")return add("product")+rows(list.filter(x=>x.kind==="product"));
    if(tab==="health")return ["weight","visit","vaccine","observation"].map(k=>`<section><h2>${names[k]}</h2>${add(k)}${k==="weight"?chart(weight):""}${rows(list.filter(x=>x.kind===k))}</section>`).join("");
    if(tab==="schedule")return `<label>날짜 선택 <input data-schedule-day type="date" value="${esc(selectedDay)}"></label><p><a class="btn btn--secondary" href="#/schedule?add=maji&day=${esc(selectedDay||today())}">＋ 마지 일정 추가</a></p>${agenda(selectedDay?events().filter(e=>e.date<=selectedDay && (e.end||e.date)>=selectedDay):events())}`;
    let age="";
    if(p.birth){const n=today();age=(Number(n.slice(0,4))-Number(p.birth.slice(0,4))-(n.slice(5)<p.birth.slice(5)?1:0))+"세";}
    return `<section class="mj-cover"><div class="mj-frame">${p.files?.[0]?photo(p.files[0]):'<span>마지의 대표 사진</span>'}</div><div><h1>Dear, Maji</h1><h2>우리의 작은 가족</h2><p>너와 함께하는 평범하고 소중한 날들.</p>
      ${p.joined?`<p>마지와 함께한 지 <strong>${JJ.num(JJ.date.daysTogether(p.joined))}일</strong><br><small>가족이 된 날 · ${esc(p.joined)}</small></p>`:""}
      <p>${[p.name,p.breed,p.birth && "생일 "+p.birth,age].filter(Boolean).map(esc).join(" · ")}</p>${p.updatedAt?`<button class="btn btn--secondary" data-record="maji-profile">프로필 보기</button>`:add("profile")}</div></section>
      <div class="mj-sections"><section><h2>${link("diary","최근 일상 기록")}</h2>${rows(stories().slice(0,2))}</section><section><h2>${link("album","최근 사진")}</h2>${gallery(3)}</section>
      <section><h2>${link("health","건강 기록")}</h2><p>${weight.length?"최근 체중 · "+esc(weight[0].weight)+" kg":"아직 체중 기록이 없어요."}</p>${visit?"최근 병원 방문 · "+esc(visit.date):""}</section>
      <section><h2>${link("schedule","다가오는 일정")}</h2>${agenda(events().filter(e=>(e.end||e.date)>=today()).slice(0,3))}</section></div>`;
  }
  function input(r,k){
    const v=esc(r[k] || ""), opts=choices[k] || (k==="category"?choices[r.kind]:null);
    const type=["date","joined","birth","next"].includes(k)?"date":["price","cost","weight"].includes(k)?"number":"text";
    let control;
    if(opts)control=`<select name="${k}"><option value="">선택</option>${opts.map(o=>`<option ${r[k]===o?"selected":""}>${o}</option>`).join("")}</select>`;
    else if(k==="notes")control=`<textarea name="notes" rows="3" maxlength="4000">${v}</textarea>`;
    else control=`<input type="${type}" name="${k}" value="${v}" ${type==="number"?'min="'+(k==="weight"?'0.01':'0')+'" step="'+(k==="weight"?'0.01':'1')+'"':''} ${["birth","joined"].includes(k)?'max="'+today()+'"':''} ${["date","weight"].includes(k)||r.kind==="diary"&&k==="title"?"required":""} maxlength="4000">`;
    return `<label>${labels[k]}${control}</label>`;
  }
  function accept(archive) {
    records=archive.records;
    JJ.data.memories=[...JJ.data.memories.filter(x=>x.kind!=="diary"),...archive.stories.map(x=>({...x,photoCount:x.photos.length,tone:"stone"}))];
  }
  const readFile=file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
  return {title:"Dear, Maji",nav:"maji",homeLink(){const s=stories()[0];return s?`<a href="#/maji/diary">마지의 최근 일상 · ${esc(s.title)}</a>`:"";},
    render(params){const tab=Object.hasOwn(tabs,params.tab)?params.tab:"home";return `<article class="mj container"><nav aria-label="마지 메뉴">${Object.entries(tabs).map(([k,v])=>`<a href="#/maji/${k}" ${k===tab?'aria-current="page"':""}>${v}</a>`).join("")}</nav>${tab==="home"?"":`<header><small>Dear, Maji</small><h1>${tabs[tab]}</h1></header>`}<p class="mj-status" role="status"></p><div data-body></div><dialog class="mj-dialog" aria-label="마지 기록"><div data-dialog></div></dialog></article>`;},
    mount(root,params){
      const tab=Object.hasOwn(tabs,params.tab)?params.tab:"home", area=root.querySelector(".mj"), body=area.querySelector("[data-body]"), dlg=area.querySelector("dialog"), box=dlg.firstElementChild, status=area.querySelector('[role=status]');
      let selectedDay="";
      let alive=true,busy=false,ready=false,loading=false,reading=0;
      const cloud=JJ.cloud.enabled;
      function draw(){body.innerHTML=content(tab,selectedDay);const picker=body.querySelector("[data-schedule-day]");if(picker)picker.onchange=()=>{selectedDay=picker.value;draw();};JJ.cloud.hydrate(body);}
      async function refresh(){
        if(loading||dlg.open)return;
        loading=true;
        try{if(cloud){status.textContent="Drive에서 불러오는 중…";const res=await JJ.cloud.api("majiList");if(!alive)return;accept(res.archive);}
          ready=true;status.textContent=cloud?"Google Drive와 동기화됨":"미리보기 · 이 창에서만 기록이 유지돼요.";draw();
        }catch(e){if(alive){ready=false;status.innerHTML='마지 기록을 불러올 수 없어요. 서버 연결과 배포 버전을 확인해 주세요. <button data-retry>다시 시도</button>';}}finally{loading=false;}
      }
      function modal(html){box.classList.remove("mj-zoom");box.innerHTML='<button class="mj-close" data-close aria-label="닫기">닫기</button>'+html;if(!dlg.open)dlg.showModal();JJ.cloud.hydrate(box);}
      function detail(r){
        modal(`<h2>${esc(title(r))}</h2><dl>${fields[r.kind].split(" ").filter(k=>r[k]).map(k=>`<dt>${labels[k]}</dt><dd>${esc(r[k])}</dd>`).join("")}</dl>${r.createdBy?`<small>작성 · ${esc(r.createdBy)}</small>`:""}
        ${(r.files||[]).map(f=>`<button class="mj-file" data-media="${esc(f.id)}" data-owner="${esc(r.id)}">${imageFile(f)?photo(f):esc(f.name)}</button>`).join("")}
        <footer><button data-edit>수정</button>${r.kind!=="profile"?'<button data-remove>삭제</button>':""}</footer><p role="status"></p>`);
        box.querySelector("[data-edit]").onclick=()=>edit(r);
        const del=box.querySelector("[data-remove]");if(del)del.onclick=()=>{del.textContent="한 번 더 눌러 삭제";del.onclick=()=>write(r,true,crypto.randomUUID());};
      }
      async function write(r,remove,request){
        if(busy)return;busy=true;
        try{if(cloud){const res=await JJ.cloud.api("majiWrite",{record:r,remove,request});accept(res.archive);}
          else {const archive={records:records.slice(),stories:stories()};const key=r.kind==="diary"?"stories":"records";archive[key]=archive[key].filter(x=>x.id!==r.id);
            if(!remove)archive[key].push({...r,updatedAt:new Date().toISOString(),photos:r.files.filter(imageFile),album:"daily",story:[r.notes||""],excerpt:r.notes||""});accept(archive);}
          if(alive){dlg.close();draw();JJ.toast(remove?"기록을 삭제했어요.":"기록을 저장했어요.");}
        }catch(e){box.querySelector('[role=status]').textContent=e.message+" · 입력을 유지했어요.";}finally{busy=false;}
      }
      function edit(r){
        const isProfile=r.kind==="profile", existing=(r.files||[]).slice(), uploads=new Map(), request=crypto.randomUUID();
        modal(`<h2>${names[r.kind]} ${r.updatedAt?"수정":"등록"}</h2><form>${fields[r.kind].split(" ").map(k=>input(r,k)).join("")}
        <fieldset><legend>${isProfile?"대표 사진":"사진·첨부"}</legend>${existing.map((f,i)=>`<label><input type="checkbox" name="keep" value="${i}" checked> ${esc(f.name)} 유지</label><label>설명<input name="caption${i}" value="${esc(f.caption||"")}" maxlength="200"></label>`).join("")}
        ${isProfile?'<label>기존 앨범 사진 선택<select name="reuse"><option value="">선택</option>'+JJ.store.memories().flatMap(m=>(m.photos||[]).filter(f=>f && typeof f.id==="string").map((f,i)=>`<option value="${esc(f.id)}">${esc(m.title)} · ${i+1}</option>`)).join("")+'</select></label>':""}
        <input name="files" type="file" accept="${isProfile?"image/*":r.kind==="visit"?"image/*,application/pdf":"image/*,video/mp4,video/quicktime,video/webm"}" ${isProfile?"":"multiple"}><small>파일당 최대 6MB · 원본 보관</small><div data-captions></div></fieldset><button type="submit">저장</button><p role="status"></p></form>`);
        const form=box.querySelector("form"), files=form.elements.files;
        files.onchange=()=>{form.querySelector("[data-captions]").innerHTML=Array.from(files.files).map((f,i)=>`<label>${esc(f.name)} 설명<input name="newcaption${i}" maxlength="200"></label>`).join("");};
        form.onsubmit=async e=>{
          e.preventDefault();if(busy)return;const data=new FormData(form), picked=Array.from(files.files), kept=data.getAll("keep").map(i=>({...existing[i],caption:data.get("caption"+i)}));
          const message=form.querySelector('[role=status]'),submit=form.querySelector("[type=submit]");
          if(picked.some(f=>f.size>6*1024*1024)||(!isProfile && picked.length+kept.length>20)){message.textContent="파일당 6MB, 기록당 20개까지 등록할 수 있어요.";return;}
          submit.disabled=true;busy=true;message.textContent="저장 중…";
          try{const record={...r};fields[r.kind].split(" ").forEach(k=>record[k]=data.get(k));record.files=isProfile&&picked.length?[]:kept;
            if(isProfile&&!picked.length&&data.get("reuse"))record.files=[{id:data.get("reuse"),type:"image/jpeg",name:"앨범에서 선택한 사진"}];
            for(const [i,file] of picked.entries()){
              if(!uploads.has(file)){const url=await readFile(file);let f;
                if(cloud)f=(await JJ.cloud.api("majiUpload",{name:file.name,type:file.type,data:url.split(",")[1]})).file;
                else{f={id:crypto.randomUUID(),name:file.name,type:file.type};previewFiles.set(f.id,url);}uploads.set(file,f);}
              record.files.push({...uploads.get(file),caption:data.get("newcaption"+i)||""});
            }
            busy=false;await write(record,false,request);
          }catch(err){message.textContent=err.message+" · 다시 시도해 주세요.";}finally{busy=false;submit.disabled=false;}
        };
      }
      async function media(r,f){
        const ticket=++reading;modal(`<h2>${esc(f.caption||f.name)}</h2><div data-view>불러오는 중…</div><footer><button data-back>기록 보기</button>${imageFile(f)?'<button data-cover>대표 사진 지정</button>':""}</footer><p role="status"></p>`);
        box.querySelector("[data-back]").onclick=()=>detail(r);
        const cover=box.querySelector("[data-cover]");if(cover)cover.onclick=()=>write({...profile(),files:[f]},false,crypto.randomUUID());
        const view=box.querySelector("[data-view]");
        try{const src=previewFiles.get(f.id)||(await JJ.cloud.api("photos",{ids:[f.id]})).photos[f.id];if(!alive||ticket!==reading||!view.isConnected)return;if(!src)throw new Error("첨부를 찾을 수 없어요.");
          const el=document.createElement(imageFile(f)?"img":f.type.startsWith("video/")?"video":"a");
          if(el.tagName==="A"){el.href=src;el.download=f.name;el.textContent="문서 내려받기";}else{el.src=src;el.controls=true;el.alt=f.caption||f.name;}view.replaceChildren(el);
          if(imageFile(f)){const zoom=document.createElement("button");zoom.textContent="크게 보기";zoom.onclick=()=>{box.classList.toggle("mj-zoom");zoom.textContent=box.classList.contains("mj-zoom")?"원래 크기":"크게 보기";};view.append(zoom);}
        }catch{view.textContent="첨부를 열 수 없어요. 다시 시도해 주세요.";}
      }
      area.onclick=e=>{const b=e.target.closest("button");if(!b)return;const d=b.dataset;
        if("retry" in d)return refresh();if(busy)return;if("close" in d)return dlg.close();if(!ready)return;
        if(d.add)edit(d.add==="profile"?profile():{kind:d.add,id:"maji-"+crypto.randomUUID(),date:today(),files:[]});
        else if(d.record){const r=all().find(x=>x.id===d.record);if(r)detail(r);}
        else if(d.media){const r=all().find(x=>x.id===d.owner),f=r?.files.find(x=>x.id===d.media);if(f)media(r,f);}
      };
      dlg.oncancel=e=>{if(busy)e.preventDefault();};
      const eventChange=()=>{if(ready&&!dlg.open)draw();};document.addEventListener("jj:events",eventChange);
      window.addEventListener("focus",refresh);refresh();
      return ()=>{alive=false;window.removeEventListener("focus",refresh);document.removeEventListener("jj:events",eventChange);};
    }
  };
})();
