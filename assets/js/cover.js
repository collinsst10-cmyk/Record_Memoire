
/* 대문 사진 설정과 재생. 사진 파일은 기존 Drive 사진 경로를 사용한다. */
JJ.cover = (() => {
  const esc = JJ.esc;
  const defaults = () => ({revision:0, auto:true, delay:8, random:false, items:[]});
  let config = defaults();
  let supported = false;
  let loadedAt = 0; // 설정을 마지막으로 받은 때 — 방금 받았으면 홈에 올 때 다시 묻지 않음
  const cache = new Map();
  function load(data) {
    supported = data?.coverVersion === 1;
    if (data?.settings) loadedAt = Date.now();
    if (data?.settings) config = data.settings.cover || defaults();
  }
  function eligible(items, today) {
    const active = items.filter(item => item.active);
    const special = active.filter(({start,end,annual}) => {
      if (!start) return false;
      if (!annual) return today >= start && today <= (end || start);
      const first = start.slice(5), last = (end || start).slice(5), day = today.slice(5);
      return first <= last ? day >= first && day <= last : day >= first || day <= last;
    });
    return special.length ? special : active.filter(item => !item.start);
  }
  function source(id) {
    if (!cache.has(id)) {
      // 다른 사진과 같은 브라우저 보관함을 씀 — 한 번 본 대표 사진은 다음 접속부터 바로 뜸
      const request = JJ.cloud.photoUrl(id).catch(error => { cache.delete(id); throw error; });
      cache.set(id, request);
    }
    return cache.get(id);
  }
  function style(img, item) {
    img.style.objectPosition = item.x + "% " + item.y + "%";
    img.style.transformOrigin = img.style.objectPosition;
    img.style.transform = "scale(" + item.zoom + ")";
  }
  // 사진 찍은 날 — 저장한 taken, 없으면 그 사진이 들어 있는 추억의 날짜, 그것도 없으면 "" (지어내지 않음)
  function takenOf(item) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(item?.taken || "")) return item.taken;
    const ids = [item?.id, item?.thumb].filter(Boolean);
    const memory = JJ.store.memories().find(m => (m.photos || []).some(p => p && (ids.includes(p.id) || ids.includes(p.thumb))));
    return memory && /^\d{4}-\d{2}-\d{2}$/.test(memory.date || "") ? memory.date : "";
  }
  function play(root) {
    const frame = root.querySelector(".hero3__visual .hero-photo");
    const photo = frame?.querySelector(".hero-photo__photo");
    const dots = frame?.querySelector(".hero-photo__dots");
    const when = frame?.querySelector(".hero-photo__date");   // 필름 프린트의 「찍은 날」
    const fallbackWhen = when ? { text: when.textContent, at: when.getAttribute("datetime"), hidden: when.hidden } : null;
    function setWhen(iso) {
      if (!when) return;
      if (iso === undefined) { when.textContent = fallbackWhen.text; when.hidden = fallbackWhen.hidden; if (fallbackWhen.at) when.setAttribute("datetime", fallbackWhen.at); else when.removeAttribute("datetime"); return; }
      when.textContent = iso ? JJ.date.dot(iso) : "";
      when.hidden = !iso;
      if (iso) when.setAttribute("datetime", iso); else when.removeAttribute("datetime");
    }
    if (!photo) return () => {};
    dots?.remove();
    const toolbar = document.createElement("div");
    toolbar.className = "cover-controls";
    toolbar.setAttribute("aria-label","대문 사진 선택");
    frame.append(toolbar);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let items = [], current = -1, timer, token = 0, stopped = false, paused = false, hover = false;
    let touch, dateKey, dayClock, pending = false;
    const image = document.createElement("img");
    image.className = "cover-layer";
    image.style.opacity = "0";
    image.alt = "";
    photo.append(image);
    const nextImage = image.cloneNode();
    photo.append(nextImage);
    let front = image, back = nextImage;
    function schedule() {
      clearTimeout(timer);
      if (!stopped && !document.hidden && !motion.matches && !paused && !hover && !touch && config.auto && items.length > 1) {
        timer = setTimeout(() => show(next()), config.delay * 1000);
      }
    }
    function next() {
      if (!config.random || items.length < 2 || current < 0) return (current+1)%items.length;
      return (current+1+Math.floor(Math.random()*(items.length-1)))%items.length;
    }
    function controls() {
      toolbar.hidden = items.length < 2;
      toolbar.replaceChildren();
      const indexes = items.length <= 7 ? items.map((_,i)=>i) :
        Array.from({length:5},(_,i)=>Math.min(Math.max(0,current-2),items.length-5)+i);
      for (const index of indexes) {
        const button = document.createElement("button");
        button.type = "button";
        button.dataset.index = index;
        button.setAttribute("aria-label", (index+1)+"번째 사진");
        if (index===current) button.setAttribute("aria-current","true");
        toolbar.append(button);
      }
      if (items.length > 7) {
        const forward = document.createElement("button");
        forward.type="button"; forward.dataset.index=(current+1)%items.length;
        forward.className="cover-next"; forward.textContent="›"; forward.setAttribute("aria-label","다음 사진");
        toolbar.append(forward);
      }
      const toggle = document.createElement("button");
      toggle.type="button"; toggle.dataset.pause=""; toggle.className="cover-next";
      toggle.textContent=paused?"▶":"Ⅱ";
      toggle.setAttribute("aria-label",paused?"자동 전환 시작":"자동 전환 멈춤");
      if (config.auto && !motion.matches) toolbar.append(toggle);
    }
    const fallbackHref = photo.getAttribute("href");
    const fallbackLabel = photo.getAttribute("aria-label");
    async function show(index) {
      clearTimeout(timer);
      const item = items[index];
      if (!item) {
        token++;
        front.style.opacity = back.style.opacity = "0";
        if (fallbackHref) photo.setAttribute("href",fallbackHref);
        if (fallbackLabel) photo.setAttribute("aria-label",fallbackLabel);
        setWhen();
        return;
      }
      if (current===index || pending) { schedule(); return; }
      const request = ++token;
      pending = true;
      try {
        const src = await source(item.id).catch(() => item.thumb ? source(item.thumb) : Promise.reject());
        if (stopped || request!==token) return;
        back.src = src;
        await back.decode();
        if (stopped || request!==token) return;
        style(back,item);
        back.alt = item.title || "대문 사진";
        front.alt = "";
        back.style.opacity = "1";
        front.style.opacity = "0";
        [front,back]=[back,front];
        setWhen(takenOf(item));
        current=index;
        photo.removeAttribute("href");
        photo.removeAttribute("aria-label");
        controls();
        const prepared=items[(index+1)%items.length];
        if (prepared && prepared.id!==item.id) source(prepared.id).catch(()=>{});
      } catch {
        current=index;
        controls();
      } finally {
        pending=false;
        schedule();
      }
    }
    function updateDay() {
      const today = JJ.anniv.todayISO();
      if (today===dateKey) return;
      dateKey=today;
      items=eligible(config.items,today);
      current=-1;
      controls();
      show(0);
    }
    toolbar.onclick = event => {
      const button = event.target.closest("button");
      if (!button) return;
      if ("pause" in button.dataset) { paused=!paused; controls(); schedule(); }
      else show(Number(button.dataset.index));
    };
    frame.onmouseenter=()=>{hover=true;schedule();};
    frame.onmouseleave=()=>{hover=false;schedule();};
    frame.ontouchstart=event=>{touch=event.touches.length===1?event.touches[0]:null;schedule();};
    frame.ontouchcancel=()=>{touch=null;schedule();};
    frame.ontouchend=event=>{
      if (!touch) return;
      const delta=event.changedTouches[0].clientX-touch.clientX;
      const vertical=event.changedTouches[0].clientY-touch.clientY;
      touch=null;
      if (items.length>1 && Math.abs(delta)>45 && Math.abs(delta)>Math.abs(vertical)) {
        if(event.cancelable) event.preventDefault();
        show((current+(delta<0?1:items.length-1))%items.length);
      } else schedule();
    };
    const visibility=()=>{if(!document.hidden)updateDay();schedule();};
    document.addEventListener("visibilitychange",visibility);
    motion.addEventListener("change",visibility);
    dayClock=setInterval(updateDay,30000);
    updateDay();
    if (supported && JJ.cloud.enabled && Date.now()-loadedAt>60000) JJ.cloud.api("settings").then(response=>{ // 1분 안에 받은 설정이면 그대로 씀
      if (stopped || (response.settings?.cover?.revision || 0)===config.revision) return;
      load(response);dateKey=null;updateDay();
    }).catch(()=>{});
    return ()=>{
      stopped=true;clearTimeout(timer);clearInterval(dayClock);
      document.removeEventListener("visibilitychange",visibility);
      motion.removeEventListener("change",visibility);
    };
  }
  function admin() {
    return '<div class="calm-card cover-admin"><h2 id="admin-section-title">대문 사진 관리</h2><p data-cover-status role="status"></p><div data-cover-editor></div></div>';
  }
  function edit(root) {
    const area=root.querySelector(".cover-admin");
    const status=area.querySelector("[data-cover-status]");
    const editor=area.querySelector("[data-cover-editor]");
    let draft=structuredClone(config), busy=false, alive=true, selected=0;
    const label = (title,name,value,min,max,step) => '<label>'+title+'<input name="'+name+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
    const album=JJ.store.memories().flatMap(memory=>(memory.photos || []).filter(photo=>photo?.id).map((photo,i)=>({id:photo.id,thumb:photo.thumb,title:memory.title+" · "+(i+1),taken:memory.date||""})));
    const uniqueAlbum=[...new Map(album.map(item=>[item.id,item])).values()];
    function say(message){ if(alive)status.textContent=message; }
    function render() {
      if(!alive)return;
      const item=draft.items[selected];
      const rows=draft.items.map((p,i)=>'<li draggable="true" data-row="'+i+'"><img data-drive-id="'+esc(p.thumb || p.id)+'" alt=""><button type="button" data-select="'+i+'" aria-pressed="'+(i===selected)+'">'+esc(p.title || "사진 "+(i+1))+'</button><button type="button" data-up="'+i+'" aria-label="위로 이동" '+(i===0?"disabled":"")+'>↑</button><button type="button" data-down="'+i+'" aria-label="아래로 이동" '+(i===draft.items.length-1?"disabled":"")+'>↓</button></li>').join("");
      const fields=item ? '<fieldset data-item><legend>선택한 사진</legend><label>제목<input name="title" maxlength="80" value="'+esc(item.title)+'"></label><label><input type="checkbox" name="active" '+(item.active?"checked":"")+'>홈에 표시</label>'+label("가로 위치","x",item.x,0,100,1)+label("세로 위치","y",item.y,0,100,1)+label("확대","zoom",item.zoom,1,2,.05)+'<label>사진 찍은 날 <small>(홈 사진 오른쪽 아래에 보여요 · 비우면 숨김)</small><input type="date" name="taken" value="'+esc(item.taken||"")+'"></label>'+'<div class="cover-previews"><div><p>PC 미리보기</p>'+JJ.ui.heroPhoto({})+'</div><div><p>모바일 미리보기</p>'+JJ.ui.heroPhoto({})+'</div></div><label>특별 표시 시작일<input type="date" name="start" value="'+esc(item.start)+'"></label><label>특별 표시 종료일<input type="date" name="end" value="'+esc(item.end)+'"></label><label><input type="checkbox" name="annual" '+(item.annual?"checked":"")+'>매년 반복</label><button type="button" data-remove>사진 제거</button></fieldset>' : "";
      editor.innerHTML='<label class="cover-drop">사진을 여기에 끌어 놓거나 파일 선택<input type="file" accept="image/*" multiple data-files></label><label>추억 앨범<select data-album><option value="">사진 선택</option>'+uniqueAlbum.map((p,i)=>'<option value="'+i+'">'+esc(p.title)+'</option>').join("")+'</select></label><h3>등록된 사진 '+draft.items.length+'장</h3><ol>'+rows+'</ol>'+fields+'<fieldset><legend>재생 설정</legend><label><input type="checkbox" data-auto '+(draft.auto?"checked":"")+'>자동 전환</label><label>전환 간격<select data-delay>'+[5,8,10,15,30].map(n=>'<option value="'+n+'" '+(draft.delay===n?"selected":"")+'>'+n+'초</option>').join("")+'</select></label><label><input type="checkbox" data-random '+(draft.random?"checked":"")+'>무작위 재생</label></fieldset><button type="button" class="btn btn--primary" data-cover-save>저장</button> <button type="button" data-cover-reload>다시 불러오기</button>';
      if(item) {
        for(const preview of editor.querySelectorAll(".cover-previews .hero-photo__photo")) {
          const img=document.createElement("img");
          img.className="cover-layer"; img.alt="";
          style(img,item);
          preview.append(img);
          source(item.thumb || item.id).then(src=>{img.src=src;}).catch(()=>{});
        }
      }
      JJ.cloud.hydrate(editor);
    }
    function add(photo) {
      if(draft.items.some(item=>item.id===photo.id)) return;
      if(draft.items.length>=40) return;
      draft.items.push({active:true,x:50,y:30,zoom:1,start:"",end:"",annual:false,taken:"",...photo});
      selected=draft.items.length-1;
    }
    async function upload(files) {
      if(busy) return;
      busy=true;const failures=[];
      try {
        const picked=Array.from(files);
        for(const [i,file] of picked.entries()) {
          if(draft.items.length>=40){failures.push("최대 40장까지 등록할 수 있어요.");break;}
          say("업로드 중 "+(i+1)+"/"+picked.length);
          try {
            const data = await file.arrayBuffer();
            if (data.byteLength > 6 * 1024 * 1024) throw new Error("원본은 6MB까지 저장할 수 있어요.");
            const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", data)),
              byte => byte.toString(16).padStart(2,"0")).join("");
            if (draft.items.some(item => item.hash === hash)) continue;
            const photo = await JJ.cloud.uploadPhoto(file);
            const original = await new Promise((resolve,reject) => {
              const reader = new FileReader();
              reader.onload = () => resolve(reader.result.split(",")[1]);
              reader.onerror = reject;
              reader.readAsDataURL(file);
            });
            const {file: stored} = await JJ.cloud.api("majiUpload", {name:file.name,type:file.type,data:original});
            const taken = (await JJ.photoBox.takenAt(file)).slice(0,10);   // 사진 속 EXIF 촬영일 (없으면 "")
            add({...photo, originalId:stored.id, hash, title:file.name.slice(0,80), taken});
          } catch (error) { failures.push(file.name + " (" + (error.message || "저장 실패") + ")"); }
        }
        say(failures.length ? "업로드 실패 · "+failures.join(", ") : "업로드 완료. 저장하면 홈에 반영돼요.");
      } finally {busy=false;render();}
    }
    function move(from,to) {
      if(!draft.items[from] || !draft.items[to] || from===to) return;
      const [item]=draft.items.splice(from,1);
      draft.items.splice(to,0,item);selected=to;render();
    }
    editor.oninput=event=>{
      const t=event.target;
      const item=draft.items[selected];
      if(t.closest("[data-item]") && t.name && item) {
        item[t.name]=t.type==="checkbox"?t.checked:t.type==="range"?Number(t.value):t.value;
        for(const img of editor.querySelectorAll(".cover-previews .cover-layer"))style(img,item);
      }
      if(t.matches("[data-auto]"))draft.auto=t.checked;
      if(t.matches("[data-random]"))draft.random=t.checked;
      if(t.matches("[data-delay]"))draft.delay=Number(t.value);
    };
    editor.onchange=event=>{
      const t=event.target;
      if(busy)return;
      if(t.matches("[data-files]"))upload(t.files);
      if(t.matches("[data-album]") && t.value!==""){add(uniqueAlbum[Number(t.value)]);render();}
    };
    let dragging=null;
    editor.ondragstart=event=>{
      const row=event.target.closest("[data-row]");
      if(row && !busy){dragging=Number(row.dataset.row);event.dataTransfer.setData("text/plain",row.dataset.row);}
    };
    editor.ondragend=()=>{dragging=null;};
    editor.ondragover=event=>{if(event.target.closest(".cover-drop,[data-row]"))event.preventDefault();};
    editor.ondrop=event=>{
      event.preventDefault();
      if(busy)return;
      const row=event.target.closest("[data-row]");
      if(event.dataTransfer.files.length && event.target.closest(".cover-drop"))upload(event.dataTransfer.files);
      else if(row && dragging!==null)move(dragging,Number(row.dataset.row));
      dragging=null;
    };
    editor.onclick=async event=>{
      const b=event.target.closest("button");
      if(!b || busy)return;
      const d=b.dataset;
      if("select" in d){selected=Number(d.select);render();}
      if("up" in d)move(Number(d.up),Number(d.up)-1);
      if("down" in d)move(Number(d.down),Number(d.down)+1);
      if("remove" in d) {
        if(b.dataset.confirm!=="yes"){b.dataset.confirm="yes";b.textContent="한 번 더 눌러 제거";return;}
        draft.items.splice(selected,1);selected=Math.max(0,selected-1);render();
      }
      if("coverReload" in d || "coverSave" in d) {
        const saving="coverSave" in d;
        if(saving && draft.items.some(p=>(p.end && !p.start)||(!p.annual && p.end && p.end<p.start))) {
          say("특별 표시 시작일과 종료일을 확인해 주세요.");return;
        }
        busy=true;editor.inert=true;
        try{
          const response=saving?await JJ.cloud.api("saveSettings",{settings:{cover:draft}}):await JJ.cloud.api("settings");
          if(!response.settings || (saving && response.settings.cover?.revision!==draft.revision+1))throw new Error("Drive 서버 업데이트가 필요해요.");
          load(saving?{...response,coverVersion:1}:response);
          draft=structuredClone(config);selected=Math.min(selected,Math.max(0,draft.items.length-1));render();
          say(saving?"Drive에 저장했어요.":"Drive에서 다시 불러왔어요.");
        }catch(error){say(error.message);}
        finally{busy=false;editor.inert=false;}
      }
    };
    async function connect() {
      editor.innerHTML = "";
      if (!JJ.cloud.enabled || !JJ.cloud.user()) {
        say("대문 사진 관리를 이용하려면 로그인해 주세요.");
        return;
      }
      say("Drive 설정을 확인하고 있어요.");
      try {
        const response = await JJ.cloud.api("settings");
        if (!alive) return;
        load(response);
        if (!supported) throw Object.assign(new Error(), {code:"version"});
        draft = structuredClone(config);
        say("");
        render();
      } catch (error) {
        if (!alive) return;
        const messages = {
          version:"운영 서버에 대문 사진 저장 기능이 배포되지 않았어요.",
          forbidden:"이 계정에는 대문 사진을 관리할 권한이 없어요.",
          auth:"로그인 세션이 만료됐어요. 다시 연결해 주세요."
        };
        say(messages[error.code] || "Drive 설정에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.");
        const retry = document.createElement("button");
        retry.type = "button";
        retry.className = "btn btn--secondary";
        retry.textContent = "다시 확인";
        retry.addEventListener("click", connect);
        editor.replaceChildren(retry);
      }
    }
    connect();
    return ()=>{alive=false;};
  }
  return { load, play, admin, edit };
})();
