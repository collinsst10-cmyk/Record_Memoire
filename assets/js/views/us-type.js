/**
 * 우리 사이 › 성격 유형 화면 (2026-12-28) — #/us/type (소개 · 결과) · #/us/typetest?who=0|1 (문항 하나씩)
 * 문항 · 채점 · 글은 us16.js, 저장은 us.js, 틀(이름표 · 이어서 하기 · 문항 넘기기)은 views/us.js 의 JJ.usKit
 */
JJ.usType = (function () {
  const T = () => JJ.us16, U = () => JJ.us, K = () => JJ.usKit;
  const esc = (v) => JJ.esc(v == null ? "" : String(v));

  const sure = (s) => (s.flat ? "판정하기 어려워요" : s.near.length ? `${s.near.map((a) => `${a.left}·${a.right}`).join(", ")} 가운데` : "뚜렷해요");
  function card(who, r) {
    const s = T().score(r.ans), t = T().about(s.type);
    return `<article class="us-card us-card--p${who}">
      <p class="us-card__top">${K().tag(who)}<span>${esc(t.nick)}</span></p>
      <h3 class="us-code">${s.type}</h3>
      <p class="us-sure${s.flat || s.near.length ? "" : " is-sure"}">${esc(sure(s))}</p>
      <p class="us-card__line">${esc(t.line)}</p>
      <ul class="us-good" role="list">${t.good.map((g) => `<li>${esc(g)}</li>`).join("")}</ul>
    </article>`;
  }
  // 네 줄: 왼쪽 글자 ↔ 오른쪽 글자 사이의 두 사람 자리
  function scales(list) {
    const L = T().LETTERS;
    return `<ul class="us-axes" role="list">${T().AXES.map((a, i) => {
      const xs = list.map(([who, r]) => ({ who, ...T().score(r.ans).axes[i] })), close = xs.length === 2 && Math.abs(xs[0].pos - xs[1].pos) < 6;
      const side = (x, j) => (close ? (x.pos < xs[1 - j].pos || (x.pos === xs[1 - j].pos && !j) ? " is-left" : " is-right") : "");
      const end = (k) => `<span class="us-axis__end"><b>${k}</b>${L[k].name}</span>`;
      return `<li class="us-axis"><strong>${a.label}</strong>${end(a.left)}
        <div class="us-area__bar us-scale__bar" role="img" aria-label="${xs.map((x) => `${esc(U().name(x.who))} ${L[x.letter].name}${x.near ? ", 가운데에 가까움" : ""}`).join(" · ")}"><u style="left:50%"></u>${xs.map((x, j) => `<b class="us-area__dot us-area__dot--p${x.who}${side(x, j)}" style="left:${x.pos}%"></b>`).join("")}</div>
        ${end(a.right)}</li>`;
    }).join("")}</ul>`;
  }
  function why(who, r) {
    const s = T().score(r.ans), near = s.near.map((a) => a.label).join(" · ");
    const note = s.flat ? "거의 모든 문항에 같은 번호를 골라서 정확히 보기 어려워요. 다시 한번 답해 보세요." : near ? `${near}은 가운데에 가까워서 반대쪽 모습도 함께 있어요.` : "";
    return `<article class="us-card us-why"><p class="us-card__top">${K().tag(who)}<strong>${s.type}</strong></p>
      <ul class="us-means" role="list">${s.axes.map((a) => `<li><b>${a.letter}</b>${esc(T().LETTERS[a.letter].is)}</li>`).join("")}</ul>${note ? `<p>${esc(note)}</p>` : ""}</article>`;
  }
  const about = `<p class="us-about">MBTI와 같은 네 글자로 나누지만 정식 MBTI® 검사는 아니에요. 문항과 채점은 공개 검사 <a href="https://openpsychometrics.org/tests/OJTS/" target="_blank" rel="noopener">OEJTS 1.2</a>(Eric Jorgenson, <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>)를 우리말로 옮겼어요. 유형은 바뀔 수 있고, 궁합을 정해 주지는 않아요.</p>`;
  const sec = (name, head, body) => `<section class="pg-sec us-pg" data-pg-sec="${name}">${head}${body}</section>`;
  const h2 = (t, more = "") => `<header class="fam-head"><h2>${esc(t)}</h2>${more}</header>`;

  function solo(who, r) {
    return sec("내 결과", K().kinds("type") + h2(`${U().call(who)}의 성격 유형`), `<div class="us-duo us-duo--one">${card(who, r)}</div>${JJ.usRoom.door("typetalk", who, "장점과 단점, 상대에게 보이는 모습까지 상담사가 풀어 드려요.")}${scales([[who, r]])}`)
      + sec("분석", h2("분석"), `<div class="us-cares us-cares--solo">${why(who, r)}</div><p class="us-try"><small>스스로 해 볼 작은 한 가지</small>${esc(T().care(T().score(r.ans)).mine)}</p>${about}${K().foot([who], "typetest")}`);
  }
  function results(r0, r1) {
    const s = [T().score(r0.ans), T().score(r1.ans)], p = T().pair(s[0], s[1]), both = [[0, r0], [1, r1]];
    const care = (who) => {
      const c = T().care(s[who]);
      return `<article class="us-care us-care--p${who}">
        <p class="us-card__top">${K().tag(1 - who)}<span>${esc(U().call(1 - who))}가 ${esc(U().call(who))}에게</span></p>
        <ul class="us-dos" role="list">${c.dos.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <p><small>피하면 좋아요</small>${esc(c.dont)}</p>
        <p class="us-care__mine"><small>${esc(U().call(who))}가 스스로 해 볼 한 가지</small>${esc(c.mine)}</p>
      </article>`;
    };
    const together = (a) => `<li class="us-both"><p><strong>${a.label}</strong><span>${a.same ? "닮았어요" : "달라요"}</span>${a.letters.map((k, w) => `<b class="us-num us-num--p${w}">${k}</b>`).join("")}</p>${esc(a.text)}</li>`;
    return sec("우리 두 사람", `${K().kinds("type")}<header class="fam-head"><h1>${esc(p.title)}</h1></header>`, `<div class="us-duo us-duo--pair">${card(0, r0)}${card(1, r1)}</div>${JJ.usRoom.door("typetalk", Math.max(0, U().me()), p.sum)}`)
      + sec("점수와 분석", h2("점수와 분석", `<p class="us-key">${K().tag(0)}${K().tag(1)}</p>`), `${scales(both)}<div class="us-cares">${why(0, r0)}${why(1, r1)}</div>${about}`)
      + sec("서로에게", h2("서로에게 이렇게 해 주세요"), `<div class="us-cares">${care(1)}${care(0)}</div>`)
      + sec("함께할 때", h2("함께할 때 이렇게 해 보세요"), `<ul class="us-boths" role="list">${p.axes.map(together).join("")}</ul>${K().foot([0, 1], "typetest")}`);
  }

  function step(who, d) {
    const q = T().QUESTIONS[d.at], total = T().QUESTIONS.length;
    if (!q) return `${K().bar(d, total, total)}<form class="us-q us-last" data-last><h1>모두 답했어요</h1><button class="fam-btn fam-btn--navy us-done" type="submit">결과 보기</button></form>`;
    return `${K().bar(d, total)}<div class="us-q us-q--two"><h1 id="us-q">나는 어느 쪽에 더 가까울까요?</h1>
      <div class="us-pick"><div class="us-two"><p>${esc(q.left)}</p><p>${esc(q.right)}</p></div>
      <div class="us-opts us-opts--5" role="group" aria-labelledby="us-q">${T().SCALE.map((t, i) => K().opt(d.ans[q.key], i + 1, `${t} (${i < 2 ? q.left : i > 2 ? q.right : "둘 다"})`)).join("")}</div>
      <p class="us-ends" aria-hidden="true"><span>왼쪽</span><span>가운데</span><span>오른쪽</span></p></div></div>`;
  }
  return { solo, results, step };
})();
