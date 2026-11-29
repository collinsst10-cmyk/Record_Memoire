/**
 * 여행 계획 › 일정관리 › 일별 일정 아래 「여행 일정 통계」 (2026-11-29)
 *   JJ.schedStats.render({ trip, title, rows })   rows: [{ type, label, min }] 일정 한 건씩 (소요시간 없는 것은 min 0)
 *   JJ.schedStats.mount(root) → 정리 함수
 *   수면(type "sleep")은 「수면시간 포함」을 끄면 빼고 다시 계산 (이 화면에서만 기억, 처음은 포함)
 * 저장하지 않고 일정에서 바로 계산 (이동경로는 더하지 않음). 색 · 아이콘은 trip-icons.js
 * 비율은 정수로, 합이 100 이 되게 큰 나머지부터 1씩 올림 (0 이 되는 유형은 「1% 미만」)
 * 화면을 다시 그릴 때 값이 그대로면 아무것도 움직이지 않고, 바뀌었으면 도넛 · 시간 숫자만 이전 값에서 이어짐
 * (행의 추가 · 삭제 · 높이는 공통 모션 엔진이 처리)
 */
window.JJ = window.JJ || {};

JJ.schedStats = (function () {
  const esc = (v) => JJ.esc(v == null ? "" : String(v));
  const pad = (n) => String(n).padStart(2, "0");
  const ORDER = []; // 처음 나온 순서 (시간이 같을 때 자리가 흔들리지 않게)

  function calc(rows) {
    const by = new Map();
    rows.forEach((x) => {
      const m = Math.round(Number(x.min));
      if (!(m > 0)) return;
      if (!ORDER.includes(x.type)) ORDER.push(x.type);
      const g = by.get(x.type) || { type: x.type, label: x.label, min: 0 };
      g.min += m;
      by.set(x.type, g);
    });
    const xs = [...by.values()].sort((a, b) => b.min - a.min || ORDER.indexOf(a.type) - ORDER.indexOf(b.type));
    const total = xs.reduce((s, x) => s + x.min, 0);
    if (total) {
      xs.forEach((x) => { x.raw = (x.min / total) * 100; x.pct = Math.floor(x.raw); });
      let left = 100 - xs.reduce((s, x) => s + x.pct, 0);
      xs.slice().sort((a, b) => b.raw - b.pct - (a.raw - a.pct)).forEach((x) => { if (left > 0) { x.pct++; left--; } });
      xs.forEach((x) => { x.text = x.pct ? `${x.pct}%` : "1% 미만"; x.html = x.pct ? `${x.pct}<small>%</small>` : "<small>1% 미만</small>"; });
    }
    return { xs, total };
  }
  const time = (m) => `<b>${Math.floor(m / 60)}</b><i>h</i><b>${pad(m % 60)}</b><i>min</i>`;
  const said = (m) => `${Math.floor(m / 60)}시간 ${m % 60}분`;

  /* ---------- 도넛 ---------- */
  const R = 100, r = 55;
  const at = (rad, t) => `${(100 + rad * Math.sin(t)).toFixed(3)} ${(100 - rad * Math.cos(t)).toFixed(3)}`;
  function arc(f0, f1) { // 0~1 비율 구간
    if (f1 - f0 <= 1e-5) return "";
    if (f1 - f0 > 0.9999) return `M100 ${100 - R}A${R} ${R} 0 1 1 100 ${100 + R}A${R} ${R} 0 1 1 100 ${100 - R}ZM100 ${100 - r}A${r} ${r} 0 1 0 100 ${100 + r}A${r} ${r} 0 1 0 100 ${100 - r}Z`;
    const a = f0 * 2 * Math.PI, b = f1 * 2 * Math.PI, big = f1 - f0 > 0.5 ? 1 : 0;
    return `M${at(R, a)}A${R} ${R} 0 ${big} 1 ${at(R, b)}L${at(r, b)}A${r} ${r} 0 ${big} 0 ${at(r, a)}Z`;
  }
  function pathsHtml(xs, total) {
    let f = 0;
    return xs.map((x) => { const d = arc(f, f + x.min / total); f += x.min / total; return `<path data-ts="${esc(x.type)}" fill="${JJ.tripColor(x.type)}" d="${d}"/>`; }).join("");
  }

  const noSleep = new Set(); // 수면시간을 뺀 여행
  let cur = null;   // 지금 그린 값 { trip, xs, total }
  let shown = null; // 화면에 보이는 값 (전환 중이면 중간 값) { trip, min: Map, total }
  function render(o) {
    const off = noSleep.has(o.trip);
    const { xs, total } = calc(off ? o.rows.filter((x) => x.type !== "sleep") : o.rows);
    cur = { trip: o.trip, xs, total };
    const head = `<header class="ts-head"><h3 id="ts-t">여행 일정 통계</h3><div class="ts-head__r"><p>${esc(o.title)} · 전체 일정 기준</p><label class="ts-sleep"><input type="checkbox" data-ts-sleep="${esc(o.trip)}"${off ? "" : " checked"}><span>수면시간 포함</span></label></div></header>`;
    if (!total) return `<section class="ts" data-sched-stats="1" aria-labelledby="ts-t">${head}<p class="ts-none">소요시간이 등록된 일정이 없어요.</p></section>`;
    return `<section class="ts" data-sched-stats="1" aria-labelledby="ts-t">${head}
      <div class="ts-body">
        <div class="ts-total">${JJ.tripIcon("total", 84)}<p class="ts-total__l">전체 일정 시간</p><p class="ts-total__n" data-ts-total aria-label="${said(total)}">${time(total)}</p><svg class="ts-line" viewBox="0 0 120 8" width="120" height="8" aria-hidden="true"><path d="M3 6.500C38 2.500 82 1 117 3" fill="none" stroke="#F8DA85" stroke-width="3" stroke-linecap="round"/></svg></div>
        <div class="ts-chart"><div class="ts-donut"><svg viewBox="-1 -1 202 202" role="img" aria-label="${esc(xs.map((x) => `${x.label} ${x.text}`).join(", "))}" data-ts-donut>${pathsHtml(xs, total)}</svg><p class="ts-mid" aria-hidden="true"><span data-ts-name>시간 분포</span><b data-ts-pct>100<small>%</small></b></p></div></div>
        ${listHtml(xs)}
      </div>
    </section>`;
  }
  function listHtml(xs) {
    return `<div class="ts-list"><div class="ts-cols" aria-hidden="true"><span>일정 유형</span><span>소요시간</span><span>비율</span></div>
      <ul role="list">${xs.map((x) => `<li class="ts-row" data-ts="${esc(x.type)}" style="--c:${JJ.tripColor(x.type)}"><span class="ts-name">${JJ.tripIcon(x.type, 30)}<strong>${esc(x.label)}</strong></span><span class="ts-time" aria-label="${said(x.min)}">${time(x.min)}</span><span class="ts-pct">${x.html}</span></li>`).join("")}</ul></div>`;
  }

  function mount(root) {
    const box = root.querySelector("[data-sched-stats]");
    const onSleep = (e) => { const t = e.target.closest("[data-ts-sleep]"); if (!t) return; if (t.checked) noSleep.delete(t.dataset.tsSleep); else noSleep.add(t.dataset.tsSleep); JJ.router.render(); const n = root.querySelector("[data-ts-sleep]"); if (n) n.focus({ preventScroll: true }); };
    if (box) box.addEventListener("change", onSleep);
    if (!box || !cur) return null;
    let raf = 0;
    const now = { trip: cur.trip, min: new Map(cur.xs.map((x) => [x.type, x.min])), total: cur.total };
    const donut = box.querySelector("[data-ts-donut]"), num = box.querySelector("[data-ts-total]");
    const cells = [...box.querySelectorAll(".ts-row")].map((n) => [n.dataset.ts, n.querySelector(".ts-time")]);
    const put = (get) => cells.forEach(([k, n]) => { const h = time(get(k)); if (n.innerHTML !== h) n.innerHTML = h; });
    const reset = () => { put((k) => now.min.get(k)); if (donut) donut.innerHTML = pathsHtml(cur.xs, cur.total); if (num) num.innerHTML = time(cur.total); };

    // 이전 값 → 새 값 (같은 여행 · 값이 바뀐 때만)
    const from = shown && shown.trip === now.trip && shown.total ? shown : null;
    const changed = from && now.total && (from.total !== now.total || from.min.size !== now.min.size || [...now.min].some(([k, v]) => from.min.get(k) !== v));
    const ms = changed && JJ.motion && !document.hidden ? JJ.motion.ms("height") : 0;
    if (ms) {
      // 없어진 유형은 이전 자리(뒤)에서 0 으로, 새 유형은 0 에서
      const keys = [...now.min.keys(), ...[...from.min.keys()].filter((k) => !now.min.has(k))];
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - Math.pow(1 - k, 4);
        const vals = keys.map((key) => [key, (from.min.get(key) || 0) + ((now.min.get(key) || 0) - (from.min.get(key) || 0)) * e]);
        const sum = vals.reduce((s, [, v]) => s + v, 0) || 1;
        shown = { trip: now.trip, min: new Map(vals), total: from.total + (now.total - from.total) * e };
        if (k >= 1) { raf = 0; shown = now; return reset(); }
        let f = 0;
        donut.innerHTML = vals.map(([key, v]) => { const d = arc(f, f + v / sum); f += v / sum; return d ? `<path data-ts="${esc(key)}" fill="${JJ.tripColor(key)}" d="${d}"/>` : ""; }).join("");
        num.innerHTML = time(Math.round(shown.total));
        put((k) => Math.round(shown.min.get(k)));
        raf = requestAnimationFrame(step);
      };
      step(t0);
    } else shown = now;

    /* ---------- 강조: 도넛 ↔ 행 ---------- */
    const name = box.querySelector("[data-ts-name]"), pct = box.querySelector("[data-ts-pct]");
    let hot = null;
    function light(type) {
      if (hot === type) return;
      hot = type;
      const x = type && cur.xs.find((y) => y.type === type);
      box.classList.toggle("is-hot", !!x);
      box.querySelectorAll("[data-ts]").forEach((n) => n.classList.toggle("is-hit", !!x && n.dataset.ts === type));
      if (!name) return;
      name.textContent = x ? x.label : "시간 분포";
      pct.innerHTML = x ? (x.pct ? `${x.pct}<small>%</small>` : "<small>1% 미만</small>") : "100<small>%</small>";
    }
    const over = (e) => { const n = e.target.closest("[data-ts]"); light(n && box.contains(n) ? n.dataset.ts : null); };
    const out = () => light(null);
    box.addEventListener("pointerover", over);
    box.addEventListener("pointerleave", out);
    return () => {
      cancelAnimationFrame(raf);
      box.removeEventListener("change", onSleep);
      box.removeEventListener("pointerover", over);
      box.removeEventListener("pointerleave", out);
    };
  }

  return { render, mount, calc };
})();
