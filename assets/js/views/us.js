/**
 * 우리 사이 — 두 사람의 좋은 점을 찾아 주는 검사 (2026-12-28)
 * ---------------------------------------------------------
 * 주소: 애착 유형 #/us (소개 · 결과) · #/us/test?who=0|1 (문항 하나씩), 성격 유형 #/us/type · #/us/typetest?who= (글과 화면은 us16.js · us-type.js), 상담실 #/us/talk · #/us/typetalk (us-talk.js · us-room.js). 「우리의 일기」 탭 줄의 마지막 탭(menu-tabs.js)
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

  /* ---------- 두 가지 검사 (열쇠 = 문항 화면 주소) ---------- */
  const KINDS = {
    test: { home: "/us", key: "jj.us.draft.p", max: 7, qs: () => U().QUESTIONS, step: (who, d) => step(who, d), latest: (who) => U().latest(who), save: (who, d) => U().save(who, d.ans, d.thanks, d.wish),
      lead: "서로의 좋은 점을 찾고, 더 다정해지는 방법을 알아보는 검사예요.", time: "7분", hint: "평소 마음대로" },
    typetest: { home: "/us/type", key: "jj.us.draft16.p", max: 5, qs: () => JJ.us16.QUESTIONS, step: (who, d) => JJ.usType.step(who, d), latest: (who) => U().latestType(who), save: (who, d) => U().saveType(who, d.ans),
      lead: "MBTI처럼 네 글자로 서로의 성격을 알아보는 검사예요.", time: "4분", hint: "평소 모습대로" },
  };
  // 두 검사를 오가는 단추 (첫 영역 맨 위)
  const kinds = (on) => `<nav class="seg us-kinds" aria-label="검사 고르기">${[["heart", "애착 유형", "#/us"], ["type", "성격 유형", "#/us/type"]].map(([k, l, h]) => `<a class="seg__item${k === on ? " is-active" : ""}" href="${h}"${k === on ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;

  /* ---------- 답하던 내용 (이 기기에만) ---------- */
  const draftKey = (who, kind) => KINDS[kind].key + who;
  function draft(who, kind) {
    try { const d = JSON.parse(localStorage.getItem(draftKey(who, kind)) || "null"); if (d && d.ans) return d; } catch (e) {}
    return { at: 0, ans: {}, thanks: "", wish: "" };
  }
  const keep = (who, kind, d) => { try { localStorage.setItem(draftKey(who, kind), JSON.stringify(d)); } catch (e) {} };
  const drop = (who, kind) => { try { localStorage.removeItem(draftKey(who, kind)); } catch (e) {} };

  /* ---------- 조각 ---------- */
  const tag = (who) => `<span class="us-who us-who--p${who}">${esc(U().name(who))}</span>`;
  const start = (who, kind, text, cls) => `<a class="fam-btn${cls ? " " + cls : ""}" href="#/us/${kind}?who=${who}">${text}</a>`;

  // 유형이 뚜렷한지, 다른 유형과의 경계에 있는지
  const sure = (s) => (s.flat ? "판정하기 어려워요" : s.maybe.length > 1 ? "여러 유형의 가운데" : s.maybe.length ? `${U().TYPES[s.maybe[0]].formal}과 경계` : "뚜렷해요");
  function typeCard(who, r) {
    const s = U().score(r.ans), t = U().TYPES[s.type];
    return `<article class="us-card us-card--p${who}">
      <p class="us-card__top">${tag(who)}<span>${esc(t.nick)}</span></p>
      <h3>${esc(t.formal)}</h3>
      <p class="us-sure${s.flat || s.maybe.length ? "" : " is-sure"}">${esc(sure(s))}</p>
      <p class="us-card__line">${esc(t.line)}</p>
      <ul class="us-good" role="list">${t.good.map((g) => `<li>${esc(g)}</li>`).join("")}</ul>
    </article>`;
  }
  // 마음 지도: 가로 = 회피, 세로 = 불안. 칸을 나누는 선 = 유형을 가르는 기준(us.js 의 REF)
  const at = (n) => ((n - 1) / (U().MAX - 1)) * 100;
  function map(list) {
    const pos = (n) => Math.min(93, Math.max(7, at(n)));
    const spots = list.map(([who, r]) => ({ who, ...U().score(r.ans) }));
    const close = spots.length === 2 && Math.abs(spots[0].a - spots[1].a) < 1.2 && Math.abs(spots[0].v - spots[1].v) < .8;
    const T = U().TYPES, R = U().REF, x = at(R.v.cut), y = at(R.a.cut);
    const text = spots.map((s) => `${U().name(s.who)} ${T[s.type].formal}`).join(", ");
    // 두 점이 겹치면 양옆으로 벌림 (왼쪽 사람은 왼쪽으로)
    const shift = (i) => (close ? (spots[i].v < spots[1 - i].v || (spots[i].v === spots[1 - i].v && !i) ? -20 : 20) : 0);
    return `<figure class="us-map" role="img" aria-label="마음 지도. ${esc(text)}">
      <span class="us-map__ax us-map__ax--t">불안이 높아요</span>
      <div class="us-map__box" style="grid-template:${100 - y}fr ${y}fr / ${x}fr ${100 - x}fr">
        ${["A", "F", "S", "V"].map((k) => `<i class="us-map__q">${T[k].formal}</i>`).join("")}
        ${spots.map((s, i) => `<b class="us-map__me us-map__me--p${s.who}" style="left:${pos(s.v)}%;bottom:clamp(25px, ${pos(s.a)}%, calc(100% - 25px))${close ? `;margin-left:${shift(i)}px` : ""}">${esc(U().name(s.who))}</b>`).join("")}
      </div>
      <span class="us-map__ax us-map__ax--l">가까움이 편해요</span><span class="us-map__ax us-map__ax--r">회피가 높아요</span>
    </figure>`;
  }
  /* ---------- 점수와 분석 ---------- */
  function scales(list) {
    const row = (k, label, ends) => {
      const r = U().REF[k], xs = list.map(([who, res]) => [who, U().score(res.ans)[k]]);
      const same = xs.length === 2 && Math.abs(xs[0][1] - xs[1][1]) < .3;
      return `<li class="us-scale"><p><strong>${label}</strong><span>${xs.map(([who, n]) => `<b class="us-num us-num--p${who}">${esc(U().name(who))} ${U().num(n)}</b>`).join("")}</span></p>
        <div class="us-area__bar us-scale__bar" role="img" aria-label="${xs.map(([who, n]) => `${esc(U().name(who))} ${U().num(n)}점`).join(", ")}, 평균 ${U().num(r.cut)}점">
          <u style="left:${at(r.cut)}%"></u>${xs.map(([who, n], i) => `<b class="us-area__dot us-area__dot--p${who}${same ? (n < xs[1 - i][1] || (n === xs[1 - i][1] && !i) ? " is-left" : " is-right") : ""}" style="left:${at(n)}%"></b>`).join("")}</div>
        <small class="us-scale__ends"><span>${ends[0]}</span><span style="left:${at(r.cut)}%">평균 ${U().num(r.cut)}</span><span>${ends[1]}</span></small></li>`;
    };
    return `<ul class="us-scales" role="list">${row("a", "불안 · 사랑을 잃을까 하는 걱정", ["1 편안해요", "7 걱정돼요"])}${row("v", "회피 · 기대기 불편한 마음", ["1 편안해요", "7 불편해요"])}</ul>`;
  }
  function analysis(who, r) {
    const s = U().score(r.ans), t = U().TYPES[s.type], hi = s.facets[0], lo = s.facets[s.facets.length - 1];
    const edge = s.flat ? "거의 모든 문항에 같은 번호를 골라서 정확히 보기 어려워요. 다시 한번 답해 보세요."
      : s.maybe.length > 1 ? "비교하는 기준에 따라 다른 유형으로도 볼 수 있는 가운데 자리예요. 유형 이름보다 점수를 봐 주세요."
      : s.maybe.length ? `비교하는 기준에 따라 ${U().TYPES[s.maybe[0]].formal}으로도 볼 수 있어요. 두 유형을 함께 봐 주세요.` : "";
    return `<article class="us-card us-why">
      <p class="us-card__top">${tag(who)}<strong>${esc(t.formal)}</strong></p>
      <p>${esc(U().why(s))}${edge ? ` ${esc(edge)}` : ""}</p>
      <p><small>마음이 힘들 때</small>${esc(t.when)}</p>
      <dl class="us-facets"><div><dt>${hi.off > 0 ? "가장 두드러진 마음" : "그래도 가장 신경 쓰이는 마음"}</dt><dd>${esc(hi.label)}</dd></div><div><dt>가장 큰 힘</dt><dd>${esc(lo.ease)}</dd></div></dl>
    </article>`;
  }
  const about = `<p class="us-about">유형 문항 36개는 애착 연구에서 쓰는 검사(ECR-R)를 우리말로 옮긴 것이고, 평균은 한국 기혼 직장인 370명을 조사한 연구예요. 유형을 가르는 공식 점수는 없어서 평균을 기준으로 나눴고, 전문가의 진단을 대신하지는 않아요.</p>`;

  /* ---------- 소개 (두 사람이 다 답하기 전) ---------- */
  function intro(rs, kind) {
    const me = U().me(), T = KINDS[kind], total = T.qs().length, first = !rs.some((r, w) => r && (me === w || (me < 0 && fresh === w)));
    const card = (who) => {
      const r = rs[who], d = draft(who, kind), n = Object.keys(d.ans).length, mine = me < 0 || me === who;
      const state = r ? "답을 마쳤어요" : mine && n ? `${n}개까지 답했어요` : "아직 답하지 않았어요";
      return `<li class="us-turn us-turn--p${who}${r ? " is-done" : ""}">${tag(who)}<span class="us-turn__s">${state}</span>
        ${!r && mine ? start(who, kind, n ? "이어서 하기" : "시작하기", "fam-btn--navy") : ""}</li>`;
    };
    const done = rs.findIndex(Boolean), wait = done < 0 ? "" : `${esc(U().call(1 - done))}까지 답하면 두 사람의 결과가 함께 열려요.`;
    return `<section class="pg-sec us-pg us-pg--intro" data-pg-sec="우리 사이 검사">
      <div class="us-intro">
        ${first ? kinds(kind === "test" ? "heart" : "type") : ""}
        ${JJ.ui.scene("album")}
        <h1>우리 사이</h1>
        <p class="us-lead">${T.lead}</p>
        <ul class="us-turns" role="list">${card(0)}${card(1)}</ul>
        <p class="us-note">${wait || `각자 ${total}문항, ${T.time}쯤 걸려요. 정답은 없으니 ${T.hint} 골라 주세요.`} 고른 답은 서로에게 보이지 않아요.</p>
      </div>
    </section>`;
  }
  function solo(who, r) {
    return `<section class="pg-sec us-pg" data-pg-sec="내 결과">
      ${kinds("heart")}
      <header class="fam-head"><h2>${esc(U().call(who))}의 마음</h2></header>
      <div class="us-duo us-duo--solo">${typeCard(who, r)}${map([[who, r]])}</div>
      ${JJ.usRoom.door("talk", who, "장점과 단점, 왜 그런지까지 상담사가 풀어 드려요.")}
    </section>
    <section class="pg-sec us-pg" data-pg-sec="점수와 분석">
      <header class="fam-head"><h2>점수와 분석</h2></header>
      ${scales([[who, r]])}
      <div class="us-cares us-cares--solo">${analysis(who, r)}</div>
      ${about}${foot([who])}
    </section>`;
  }
  const foot = (whos, kind = "test") => {
    const me = U().me(), can = whos.filter((w) => me < 0 || me === w);
    return `<p class="us-foot"><span>${kind === "test" ? "마음은 시간과 관계에 따라 달라져요." : "성격 유형은 그때그때 달라질 수 있어요."} 몇 달 뒤 다시 해 보세요.</span>${can.map((w) => `<a href="#/us/${kind}?who=${w}">${can.length > 1 ? esc(U().name(w)) + " " : ""}다시 하기</a>`).join("")}</p>`;
  };

  /* ---------- 두 사람의 결과 ---------- */
  function results(r0, r1) {
    const s = [U().score(r0.ans), U().score(r1.ans)], p = U().pair(s[0].type, s[1].type), list = U().areas(s[0], s[1]);
    const top = list.slice(0, 2), grow = list[list.length - 1], differ = list.filter((a) => a.gap >= 2).sort((a, b) => b.gap - a.gap)[0];
    const pos = at;
    const row = (a) => `<li class="us-area${top.includes(a) ? " is-top" : ""}">
        <strong>${esc(a.label)}</strong>
        <span class="us-area__bar" role="img" aria-label="${[0, 1].map((w) => `${esc(U().name(w))} 7점 중 ${U().num(a.by[w])}점`).join(", ")}"><i style="width:${pos(a.avg)}%"></i>${[0, 1].map((w) => `<b class="us-area__dot us-area__dot--p${w}${a.gap < .4 ? (a.by[w] < a.by[1 - w] || (a.by[w] === a.by[1 - w] && !w) ? " is-left" : " is-right") : ""}" style="left:${pos(a.by[w])}%"></b>`).join("")}</span>
      </li>`;
    const care = (who) => {
      const t = U().TYPES[s[who].type];
      return `<article class="us-care us-care--p${who}">
        <p class="us-card__top">${tag(1 - who)}<span>${esc(U().call(1 - who))}가 ${esc(U().call(who))}에게</span></p>
        <ul class="us-dos" role="list">${t.dos.concat(s[who].facets[0].tip).map((x) => `<li>${esc(x.replace(/\.$/, ""))}</li>`).join("")}</ul>
        <blockquote>${esc(t.say)}</blockquote>
        <p><small>피하면 좋아요</small>${esc(t.dont)}</p>
        <p class="us-care__mine"><small>${esc(U().call(who))}가 스스로 해 볼 한 가지</small>${esc(t.mine)}</p>
      </article>`;
    };
    const thanks = [r0, r1].map((r, who) => (r.thanks ? `<figure class="us-thx us-thx--p${who}"><figcaption>${tag(who)}</figcaption><blockquote>${esc(r.thanks)}</blockquote></figure>` : "")).join("");
    const low = list.some((a) => a.avg < 2.5);
    return `<section class="pg-sec us-pg" data-pg-sec="우리 두 사람">
        ${kinds("heart")}
        <header class="fam-head"><h1>${esc(p.title)}</h1></header>
        <div class="us-duo">${typeCard(0, r0)}${typeCard(1, r1)}${map([[0, r0], [1, r1]])}</div>
        ${JJ.usRoom.door("talk", Math.max(0, U().me()), p.good)}
      </section>
      <section class="pg-sec us-pg" data-pg-sec="점수와 분석">
        <header class="fam-head"><h2>점수와 분석</h2></header>
        ${scales([[0, r0], [1, r1]])}
        <div class="us-cares">${analysis(0, r0)}${analysis(1, r1)}</div>
        ${about}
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
        <header class="fam-head"><h2>서로에게 이렇게 해 주세요</h2></header>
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
  function bar(d, total, home = "#/us/type") {
    const back = d.at > 0 ? `<button class="us-back" type="button" data-back>이전</button>` : `<a class="us-back" href="${home}">나가기</a>`;
    return `<div class="us-top">${back}<span class="us-prog" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${d.at}" aria-label="진행"><i style="width:${(d.at / total) * 100}%"></i></span><span class="us-top__n">${Math.min(d.at + 1, total)} / ${total}</span></div>`;
  }
  const opt = (now, v, label) => `<button class="us-opt${now === v ? " is-on" : ""}" type="button" data-v="${v}" aria-label="${esc(label)}" aria-pressed="${now === v}">${v}</button>`;
  function step(who, d) {
    const qs = U().QUESTIONS, q = qs[d.at], top = bar(d, qs.length + 1, "#/us");
    if (q) return `${top}<div class="us-q"><h1 id="us-q">${esc(U().fill(q.text, who))}</h1>
      <div class="us-pick"><div class="us-opts" role="group" aria-labelledby="us-q">${U().SCALE.map((t, i) => opt(d.ans[q.key], i + 1, `${i + 1} ${t}`)).join("")}</div>
      <p class="us-ends" aria-hidden="true"><span>${U().SCALE[0]}</span><span>${U().SCALE[3]}</span><span>${U().SCALE[6]}</span></p></div></div>`;
    return `${top}<form class="us-q us-last" data-last>
      <label><h1>요즘 ${esc(U().call(1 - who))}에게 고마웠던 일</h1><textarea class="us-text" name="thanks" maxlength="300" rows="3" placeholder="결과와 함께 ${esc(U().call(1 - who))}에게 전해져요. 비워 두어도 괜찮아요.">${esc(d.thanks)}</textarea></label>
      <fieldset><legend>같이 해 보고 싶은 일</legend><div class="us-wishes">${U().ACTS.map((a) => `<label><input type="radio" name="wish" value="${a.key}"${d.wish === a.key ? " checked" : ""}><span>${esc(a.title)}</span></label>`).join("")}</div></fieldset>
      <button class="fam-btn fam-btn--navy us-done" type="submit">결과 보기</button>
    </form>`;
  }

  JJ.usKit = { tag, foot, kinds, bar, opt };   // 성격 유형 화면(us-type.js)이 같이 씀

  JJ.views.us = {
    title: "우리 사이",
    nav: "us",
    render(params) {
      const kind = String(params.tab || "").startsWith("type") ? "typetest" : "test", T = KINDS[kind];
      if (KINDS[params.tab]) {
        const me = U().me(), who = me >= 0 ? me : params.query.who === "1" ? 1 : 0;
        return `<div class="container us us--test"><section class="pg-sec us-pg" data-pg-sec="${esc(U().name(who))}의 검사" data-test="${who}" data-kind="${kind}" data-no-swipe>${T.step(who, draft(who, kind))}</section></div>`;
      }
      const talk = params.tab === "talk" || params.tab === "typetalk";
      if (params.tab && params.tab !== "type" && !talk) return null;
      const V = kind === "test" ? { results, solo } : JJ.usType;
      const rs = [T.latest(0), T.latest(1)], me = U().me(), seer = me >= 0 ? me : fresh;
      if (talk) {
        const can = rs[0] && rs[1] ? [0, 1] : seer >= 0 && rs[seer] ? [seer] : [];
        if (can.length) return JJ.usRoom.room(params.tab, Number(params.query.who) || 0, rs, can);
      }
      const body = rs[0] && rs[1] ? V.results(rs[0], rs[1]) : (seer >= 0 && rs[seer] ? V.solo(seer, rs[seer]) : "") + intro(rs, kind);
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
    const who = Number(box.dataset.test), kind = box.dataset.kind, T = KINDS[kind], d = draft(who, kind);
    let timer = 0;
    const draw = () => { JJ.motion.swap(box, () => { box.innerHTML = T.step(who, d); }); box.scrollTop = 0; };
    function choose(v) {
      const q = T.qs()[d.at];
      if (!q || timer) return;   // 넘어가는 사이 두 번 눌리면 다음 문항에 답이 들어가지 않게
      d.ans[q.key] = v;
      box.querySelectorAll("[data-v]").forEach((b) => { const on = Number(b.dataset.v) === v; b.classList.toggle("is-on", on); b.setAttribute("aria-pressed", on); });
      timer = setTimeout(() => { timer = 0; d.at++; keep(who, kind, d); draw(); }, JJ.motion.ms("content"));
    }
    function onClick(e) {
      const o = e.target.closest("[data-v]");
      if (o) return choose(Number(o.dataset.v));
      if (e.target.closest("[data-back]") && !timer) { d.at--; keep(who, kind, d); draw(); }
    }
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector("dialog[open]")) return;
      if (/^[1-7]$/.test(e.key) && Number(e.key) <= T.max && T.qs()[d.at]) choose(Number(e.key));
    }
    function onInput(e) { if (e.target.name === "thanks" || e.target.name === "wish") { d[e.target.name] = e.target.value; keep(who, kind, d); } }
    function onSubmit(e) {
      e.preventDefault();
      const miss = T.qs().findIndex((q) => !d.ans[q.key]);
      if (miss >= 0) { d.at = miss; draw(); return; }
      try { T.save(who, d); } catch (err) { JJ.toast(err.message); return; }
      drop(who, kind);
      fresh = who;
      JJ.router.go(T.home);
    }
    box.addEventListener("click", onClick);
    box.addEventListener("input", onInput);
    box.addEventListener("submit", onSubmit);
    document.addEventListener("keydown", onKey);
    return () => {
      if (timer) { clearTimeout(timer); d.at++; keep(who, kind, d); }   // 고르자마자 나가도 답은 남김
      box.removeEventListener("click", onClick);
      box.removeEventListener("input", onInput);
      box.removeEventListener("submit", onSubmit);
      document.removeEventListener("keydown", onKey);
    };
  }
})();
