/**
 * 우리 사이 — 두 사람의 좋은 점을 찾아 주는 검사 (2026-12-28)
 * ---------------------------------------------------------
 * 주소: #/us (소개 · 결과) · #/us/test?who=0|1 (문항 하나씩). 「우리의 일기」 탭 줄의 마지막 탭(menu-tabs.js)
 * 문항 · 유형 글 · 계산은 모두 us.js. 결과는 두 사람이 다 답해야 함께 열림(먼저 한 사람은 자기 결과만)
 * 고른 답 하나하나는 화면에 보여 주지 않음. 답하던 내용은 이 기기에 남겨 이어서 할 수 있음
 */
(function () {
  const U = () => JJ.us;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const SYNC = { unsupported: "서버 업데이트 전이라 지금은 이 기기에만 보관돼요.", error: "드라이브에 연결하지 못했어요. 변경 내용은 이 기기에 두었다가 다시 보내요.", saving: "드라이브에 저장하고 있어요." };
  const dots = (iso) => iso.replaceAll("-", ". ");
  let fresh = -1;   // 이번에 막 답을 마친 사람 (누구로 로그인했는지 모를 때 자기 결과를 보여 주려고)
  let talk = 0;

  /* ---------- 답하던 내용 (이 기기에만) ---------- */
  const draftKey = (who) => `jj.us.draft.p${who}`;
  function draft(who) {
    try { const d = JSON.parse(localStorage.getItem(draftKey(who)) || "null"); if (d && d.ans) return d; } catch (e) {}
    return { at: 0, ans: {}, thanks: "", wish: "" };
  }
  const keep = (who, d) => { try { localStorage.setItem(draftKey(who), JSON.stringify(d)); } catch (e) {} };
  const drop = (who) => { try { localStorage.removeItem(draftKey(who)); } catch (e) {} };

  /* ---------- 조각 ---------- */
  const tag = (who) => `<span class="us-who us-who--p${who}">${esc(U().name(who))}</span>`;
  const start = (who, text, cls) => `<a class="fam-btn${cls ? " " + cls : ""}" href="#/us/test?who=${who}">${text}</a>`;

  function typeCard(who, r) {
    const s = U().score(r.ans), t = U().TYPES[s.type];
    return `<article class="us-card us-card--p${who}">
      <p class="us-card__top">${tag(who)}<span>${esc(t.formal)}${s.near ? "에 가까워요" : ""}</span></p>
      <h3>${esc(t.nick)}</h3>
      <p class="us-card__line">${esc(t.line)}</p>
      <ul class="us-good" role="list">${t.good.map((g) => `<li>${esc(g)}</li>`).join("")}</ul>
    </article>`;
  }
  // 마음 지도: 가로 = 회피(오른쪽일수록 혼자 정리), 세로 = 불안(위일수록 확인하고 싶음)
  function map(list) {
    const pos = (n) => 6 + ((n - 1) / 4) * 88;
    const spots = list.map(([who, r]) => ({ who, ...U().score(r.ans) }));
    const close = spots.length === 2 && Math.abs(spots[0].a - spots[1].a) < .5 && Math.abs(spots[0].v - spots[1].v) < .9;
    const text = spots.map((s) => `${U().name(s.who)}: ${U().TYPES[s.type].nick}`).join(", ");
    const T = U().TYPES;
    return `<figure class="us-map" role="img" aria-label="마음 지도. ${esc(text)}">
      <span class="us-map__ax us-map__ax--t">자주 확인하고 싶어요</span>
      <div class="us-map__box">
        <i class="us-map__q">${T.A.nick}</i><i class="us-map__q">${T.F.nick}</i><i class="us-map__q">${T.S.nick}</i><i class="us-map__q">${T.V.nick}</i>
        ${spots.map((s, i) => `<b class="us-map__me us-map__me--p${s.who}" style="left:${pos(s.v)}%;bottom:${pos(s.a)}%${close ? `;margin-left:${i ? 24 : -24}px` : ""}">${esc(U().name(s.who))}</b>`).join("")}
      </div>
      <span class="us-map__ax us-map__ax--l">같이 풀어요</span><span class="us-map__ax us-map__ax--r">혼자 정리해요</span>
    </figure>`;
  }

  /* ---------- 소개 (두 사람이 다 답하기 전) ---------- */
  function intro(rs) {
    const me = U().me();
    const card = (who) => {
      const r = rs[who], d = draft(who), n = Object.keys(d.ans).length, mine = me < 0 || me === who;
      const state = r ? "답을 마쳤어요" : mine && n ? `${n}개까지 답했어요` : "아직 답하지 않았어요";
      return `<li class="us-turn us-turn--p${who}${r ? " is-done" : ""}">${tag(who)}<span class="us-turn__s">${state}</span>
        ${!r && mine ? start(who, n ? "이어서 하기" : "시작하기", "fam-btn--navy") : ""}</li>`;
    };
    const done = rs.findIndex(Boolean), wait = done < 0 ? "" : `${esc(U().call(1 - done))}까지 답하면 두 사람의 결과가 함께 열려요.`;
    return `<section class="pg-sec us-pg us-pg--intro" data-pg-sec="우리 사이 검사">
      <div class="us-intro">
        ${JJ.ui.scene("album")}
        <h1>우리 사이</h1>
        <p class="us-lead">서로의 좋은 점을 찾고, 더 다정해지는 방법을 알아보는 검사예요.</p>
        <ul class="us-turns" role="list">${card(0)}${card(1)}</ul>
        <p class="us-note">${wait || `각자 ${U().QUESTIONS.length}문항, 4분쯤 걸려요.`} 고른 답은 서로에게 보이지 않아요.</p>
      </div>
    </section>`;
  }
  function solo(who, r) {
    const t = U().TYPES[U().score(r.ans).type];
    return `<section class="pg-sec us-pg" data-pg-sec="내 결과">
      <header class="fam-head"><h2>${esc(U().call(who))}의 마음</h2></header>
      <div class="us-duo us-duo--solo">${typeCard(who, r)}${map([[who, r]])}</div>
      <p class="us-try"><small>내가 해 볼 작은 한 가지</small>${esc(t.mine)}</p>
      ${foot([who])}
    </section>`;
  }
  const foot = (whos) => {
    const me = U().me(), can = whos.filter((w) => me < 0 || me === w);
    return `<p class="us-foot"><span>진단이 아니라 요즘의 마음을 비춰 보는 검사예요. 마음은 시간과 관계에 따라 달라져요.</span>${can.map((w) => `<a href="#/us/test?who=${w}">${can.length > 1 ? esc(U().name(w)) + " " : ""}다시 하기</a>`).join("")}</p>`;
  };

  /* ---------- 두 사람의 결과 ---------- */
  function results(r0, r1) {
    const s = [U().score(r0.ans), U().score(r1.ans)], p = U().pair(s[0].type, s[1].type), list = U().areas(s[0], s[1]);
    const top = list.slice(0, 2), grow = list[list.length - 1], differ = list.filter((a) => a.gap >= 1.5).sort((a, b) => b.gap - a.gap)[0];
    const pos = (n) => ((n - 1) / 4) * 100;
    const row = (a) => `<li class="us-area${top.includes(a) ? " is-top" : ""}">
        <strong>${esc(a.label)}</strong>
        <span class="us-area__bar" role="img" aria-label="${[0, 1].map((w) => `${esc(U().name(w))} 5점 중 ${a.by[w]}점`).join(", ")}"><i style="width:${pos(a.avg)}%"></i>${[0, 1].map((w) => `<b class="us-area__dot us-area__dot--p${w}${a.gap < .3 ? " is-same" : ""}" style="left:${pos(a.by[w])}%"></b>`).join("")}</span>
      </li>`;
    const care = (who) => {
      const t = U().TYPES[s[who].type];
      return `<article class="us-care us-care--p${who}">
        <p class="us-card__top">${tag(1 - who)}<span>${esc(U().call(1 - who))}가 ${esc(U().call(who))}에게</span></p>
        <p>${esc(t.want)}</p>
        <blockquote>${esc(t.say)}</blockquote>
        <p class="us-care__mine"><small>${esc(U().call(who))}가 해 볼 작은 한 가지</small>${esc(t.mine)}</p>
      </article>`;
    };
    const thanks = [r0, r1].map((r, who) => (r.thanks ? `<figure class="us-thx us-thx--p${who}"><figcaption>${tag(who)}</figcaption><blockquote>${esc(r.thanks)}</blockquote></figure>` : "")).join("");
    const low = list.some((a) => a.avg < 2);
    return `<section class="pg-sec us-pg" data-pg-sec="우리 두 사람">
        <header class="fam-head"><h1>${esc(p.title)}</h1></header>
        <div class="us-duo">${typeCard(0, r0)}${typeCard(1, r1)}${map([[0, r0], [1, r1]])}</div>
        <p class="us-sum">${esc(p.good)}</p>
      </section>
      <section class="pg-sec us-pg" data-pg-sec="우리의 힘">
        <header class="fam-head"><h2>우리의 힘</h2><p class="us-key">${tag(0)}${tag(1)}</p></header>
        <p class="us-sum us-sum--top"><b>${esc(top[0].label)}</b>, <b>${esc(top[1].label)}</b>에서 가장 빛나는 두 사람이에요.</p>
        <ul class="us-areas" role="list">${list.map(row).join("")}</ul>
        <div class="us-tips">
          <p><small>함께 더 키워 갈 곳</small>${esc(grow.label)}</p>
          ${differ && differ !== grow ? `<p><small>서로 다르게 느끼는 곳</small>${esc(differ.label)}</p>` : ""}
          <p class="us-tips__care"><small>이럴 때는 이렇게</small>${esc(p.care)}</p>
          ${low ? `<p class="us-tips__care"><small>요즘 많이 지쳤다면</small>둘이서만 애쓰지 말고 부부 · 커플 상담을 함께 받아 보는 것도 좋아요.</p>` : ""}
        </div>
      </section>
      <section class="pg-sec us-pg" data-pg-sec="서로에게">
        <header class="fam-head"><h2>서로에게 힘이 되는 말</h2></header>
        <div class="us-cares">${care(1)}${care(0)}</div>
      </section>
      <section class="pg-sec us-pg" data-pg-sec="함께 해요">
        <header class="fam-head"><h2>함께 해 봐요</h2>${U().didCount() ? `<p class="us-key">함께 해 본 일 ${U().didCount()}가지</p>` : ""}</header>
        ${thanks ? `<div class="us-thxs">${thanks}</div>` : ""}
        <ul class="us-acts" role="list">${plan(r0, r1, list).map(actRow).join("")}</ul>
        <div class="us-talk"><small>오늘의 대화</small><p data-talk>${esc(talks(p)[talk % talks(p).length])}</p><button class="fam-btn" type="button" data-next-talk>다른 질문</button></div>
        ${foot([0, 1])}
      </section>`;
  }
  const talks = (p) => [p.talk, ...U().TALKS];
  // 체크해도 목록이 바로 바뀌지 않게 이번에 본 세 가지를 그대로 둠
  let picked = { sig: "", list: [] };
  function plan(r0, r1, list) {
    const sig = r0.id + r1.id + (r0.updatedAt || "") + r0.wish + r1.wish;
    if (picked.sig !== sig) picked = { sig, list: U().plan(r0, r1, list) };
    return picked.list;
  }
  const actRow = (a) => {
    const d = U().did(a.key);
    return `<li><button class="us-act${d ? " is-did" : ""}" type="button" data-act="${a.key}" aria-pressed="${!!d}"><i class="us-act__c" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6 12.5 4 4 8-9"/></svg></i><span><strong>${esc(a.title)}</strong><small>${d ? `${dots(d.date)} 함께 했어요` : esc(a.text)}</small></span></button></li>`;
  };

  /* ---------- 문항 하나씩 ---------- */
  function step(who, d) {
    const qs = U().QUESTIONS, q = qs[d.at], total = qs.length + 1, back = d.at > 0 ? `<button class="us-back" type="button" data-back>이전</button>` : `<a class="us-back" href="#/us">나가기</a>`;
    const bar = `<div class="us-top">${back}<span class="us-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${d.at}" aria-label="진행"><i style="width:${(d.at / total) * 100}%"></i></span><span class="us-top__n">${d.at + 1} / ${total}</span></div>`;
    if (q) return `${bar}<div class="us-q"><h1 id="us-q">${esc(U().fill(q.text, who))}</h1>
      <div class="us-opts" role="group" aria-labelledby="us-q">${U().SCALE.map((t, i) => `<button class="us-opt${d.ans[q.key] === i + 1 ? " is-on" : ""}" type="button" data-v="${i + 1}" aria-pressed="${d.ans[q.key] === i + 1}">${t}</button>`).join("")}</div></div>`;
    return `${bar}<form class="us-q us-last" data-last>
      <label><h1>요즘 ${esc(U().call(1 - who))}에게 고마웠던 일</h1><textarea class="us-text" name="thanks" maxlength="300" rows="3" placeholder="결과와 함께 ${esc(U().call(1 - who))}에게 전해져요. 비워 두어도 괜찮아요.">${esc(d.thanks)}</textarea></label>
      <fieldset><legend>같이 해 보고 싶은 일</legend><div class="us-wishes">${U().ACTS.map((a) => `<label><input type="radio" name="wish" value="${a.key}"${d.wish === a.key ? " checked" : ""}><span>${esc(a.title)}</span></label>`).join("")}</div></fieldset>
      <button class="fam-btn fam-btn--navy us-done" type="submit">결과 보기</button>
    </form>`;
  }

  JJ.views.us = {
    title: "우리 사이",
    nav: "us",
    render(params) {
      if (params.tab === "test") {
        const me = U().me(), who = me >= 0 ? me : params.query.who === "1" ? 1 : 0;
        return `<div class="container us us--test"><section class="pg-sec us-pg" data-pg-sec="${esc(U().name(who))}의 검사" data-test="${who}" data-no-swipe>${step(who, draft(who))}</section></div>`;
      }
      if (params.tab) return null;
      const rs = [U().latest(0), U().latest(1)], me = U().me(), seer = me >= 0 ? me : fresh;
      const body = rs[0] && rs[1] ? results(rs[0], rs[1]) : (seer >= 0 && rs[seer] ? solo(seer, rs[seer]) + intro(rs) : intro(rs));
      return `${JJ.menuTabs.strip("diary", "us")}<p class="fam-sync" data-sync role="status">${SYNC[U().syncState()] || ""}</p><div class="container us" data-us>${body}</div>`;
    },
    mount(root) {
      const test = root.querySelector("[data-test]");
      return test ? mountTest(test) : mountHome(root);
    },
  };

  function mountHome(root) {
    const area = root.querySelector("[data-us]");
    const onData = () => JJ.router.render();
    const onSync = (e) => { const s = root.querySelector("[data-sync]"); if (s) s.textContent = SYNC[e.detail.state] || ""; };
    function onClick(e) {
      const act = e.target.closest("[data-act]");
      if (act) { try { U().toggle(act.dataset.act); } catch (err) { JJ.toast(err.message); } return; }
      if (e.target.closest("[data-next-talk]")) {
        const rs = [U().latest(0), U().latest(1)].map((r) => U().score(r.ans).type), xs = talks(U().pair(rs[0], rs[1]));
        talk = (talk + 1) % xs.length;
        const el = area.querySelector("[data-talk]");
        JJ.motion.swap(el, () => { el.textContent = xs[talk]; });
      }
    }
    document.addEventListener("jj:us", onData);
    document.addEventListener("jj:us-sync", onSync);
    area.addEventListener("click", onClick);
    U().refresh();
    return () => {
      document.removeEventListener("jj:us", onData);
      document.removeEventListener("jj:us-sync", onSync);
      area.removeEventListener("click", onClick);
    };
  }

  function mountTest(box) {
    const who = Number(box.dataset.test), d = draft(who);
    let timer = 0;
    const draw = () => { JJ.motion.swap(box, () => { box.innerHTML = step(who, d); }); box.scrollTop = 0; };
    function choose(v) {
      const q = U().QUESTIONS[d.at];
      if (!q || timer) return;   // 넘어가는 사이 두 번 눌리면 다음 문항에 답이 들어가지 않게
      d.ans[q.key] = v;
      box.querySelectorAll("[data-v]").forEach((b) => { const on = Number(b.dataset.v) === v; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
      timer = setTimeout(() => { timer = 0; d.at++; keep(who, d); draw(); }, JJ.motion.ms("content"));
    }
    function onClick(e) {
      const o = e.target.closest("[data-v]");
      if (o) return choose(Number(o.dataset.v));
      if (e.target.closest("[data-back]") && !timer) { d.at--; keep(who, d); draw(); }
    }
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
      if (/^[1-5]$/.test(e.key) && U().QUESTIONS[d.at]) choose(Number(e.key));
    }
    function onInput(e) { if (e.target.name === "thanks" || e.target.name === "wish") { d[e.target.name] = e.target.value; keep(who, d); } }
    function onSubmit(e) {
      e.preventDefault();
      const miss = U().QUESTIONS.findIndex((q) => !d.ans[q.key]);
      if (miss >= 0) { d.at = miss; draw(); return; }
      try { U().save(who, d.ans, d.thanks, d.wish); } catch (err) { JJ.toast(err.message); return; }
      drop(who);
      fresh = who;
      JJ.router.go("/us");
    }
    box.addEventListener("click", onClick);
    box.addEventListener("input", onInput);
    box.addEventListener("submit", onSubmit);
    document.addEventListener("keydown", onKey);
    return () => {
      if (timer) { clearTimeout(timer); d.at++; keep(who, d); }   // 고르자마자 나가도 답은 남김
      box.removeEventListener("click", onClick);
      box.removeEventListener("input", onInput);
      box.removeEventListener("submit", onSubmit);
      document.removeEventListener("keydown", onKey);
    };
  }
})();
