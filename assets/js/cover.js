
/* 대문 사진 설정과 재생. 사진 파일은 기존 Drive 사진 경로를 사용한다. */
JJ.cover = (() => {
  const esc = JJ.esc;
  const defaults = () => ({revision:0, auto:true, delay:8, random:false, items:[]});
  let config = defaults();
  let supported = false;
  const cache = new Map();
  function load(data) {
    supported = data?.coverVersion === 1;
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
      const request = JJ.cloud.api("photos", {ids:[id]}).then(response => {
        if (!response.photos?.[id]) throw new Error("사진을 불러올 수 없어요.");
        return response.photos[id];
      }).catch(error => { cache.delete(id); throw error; });
      cache.set(id, request);
    }
    return cache.get(id);
  }
  function style(img, item) {
    img.style.objectPosition = item.x + "% " + item.y + "%";
    img.style.transformOrigin = img.style.objectPosition;
    img.style.transform = "scale(" + item.zoom + ")";
  }
  function play(root) {
    const frame = root.querySelector(".hero3__visual .hero-photo");
    const photo = frame?.querySelector(".hero-photo__photo");
    const dots = frame?.querySelector(".hero-photo__dots");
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
    if (supported && JJ.cloud.enabled) JJ.cloud.api("settings").then(response=>{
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
    const album=JJ.store.memories().flatMap(memory=>(memory.photos || []).filter(photo=>photo?.id).map((photo,i)=>({id:photo.id,thumb:photo.thumb,title:memory.title+" · "+(i+1)})));
    const uniqueAlbum=[...new Map(album.map(item=>[item.id,item])).values()];
    function say(message){ if(alive)status.textContent=message; }
    function render() {
      if(!alive)return;
      const item=draft.items[selected];
      const rows=draft.items.map((p,i)=>'<li draggable="true" data-row="'+i+'"><img data-drive-id="'+esc(p.thumb || p.id)+'" alt=""><button type="button" data-select="'+i+'" aria-pressed="'+(i===selected)+'">'+esc(p.title || "사진 "+(i+1))+'</button><button type="button" data-up="'+i+'" aria-label="위로 이동" '+(i===0?"disabled":"")+'>↑</button><button type="button" data-down="'+i+'" aria-label="아래로 이동" '+(i===draft.items.length-1?"disabled":"")+'>↓</button></li>').join("");
      const fields=item ? '<fieldset data-item><legend>선택한 사진</legend><label>제목<input name="title" maxlength="80" value="'+esc(item.title)+'"></label><label><input type="checkbox" name="active" '+(item.active?"checked":"")+'>홈에 표시</label>'+label("가로 위치","x",item.x,0,100,1)+label("세로 위치","y",item.y,0,100,1)+label("확대","zoom",item.zoom,1,2,.05)+'<div class="cover-previews"><div><p>PC 미리보기</p>'+JJ.ui.heroPhoto({})+'</div><div><p>모바일 미리보기</p>'+JJ.ui.heroPhoto({})+'</div></div><label>특별 표시 시작일<input type="date" name="start" value="'+esc(item.start)+'"></label><label>특별 표시 종료일<input type="date" name="end" value="'+esc(item.end)+'"></label><label><input type="checkbox" name="annual" '+(item.annual?"checked":"")+'>매년 반복</label><button type="button" data-remove>사진 제거</button></fieldset>' : "";
      editor.innerHTML='<label class="cover-drop">사진을 여기에 끌어 놓거나 파일 선택<input type="file" accept="image/*" multiple data-files></label><label>추억 앨범<select data-album><option value="">사진 선택</option>'+uniqueAlbum.map((p,i)=>'<option value="'+i+'">'+esc(p.title)+'</option>').join("")+'</select></label><ol>'+rows+'</ol>'+fields+'<fieldset><legend>재생 설정</legend><label><input type="checkbox" data-auto '+(draft.auto?"checked":"")+'>자동 전환</label><label>전환 간격<select data-delay>'+[5,8,10,15,30].map(n=>'<option value="'+n+'" '+(draft.delay===n?"selected":"")+'>'+n+'초</option>').join("")+'</select></label><label><input type="checkbox" data-random '+(draft.random?"checked":"")+'>무작위 재생</label></fieldset><button type="button" class="btn btn--primary" data-cover-save>저장</button> <button type="button" data-cover-reload>다시 불러오기</button>';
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
      draft.items.push({...photo,active:true,x:50,y:30,zoom:1,start:"",end:"",annual:false});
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
            const photo=await JJ.cloud.uploadPhoto(file);
            add({...photo,title:file.name.slice(0,80)});
          } catch { failures.push(file.name); }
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
    if(!JJ.cloud.enabled || !supported){say("대문 사진을 관리하려면 로그인과 Drive 서버 업데이트가 필요해요.");}
    else render();
    return ()=>{alive=false;};
  }
  return { load, play, admin, edit };
})();
