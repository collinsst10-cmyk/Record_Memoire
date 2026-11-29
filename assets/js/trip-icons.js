/**
 * 여행 일정 유형 아이콘 — 직접 만든 컬러 플랫 SVG (공통 에셋, 사용자 요청 2026-11-29)
 *   JJ.tripIcon("sight", 30)  → <svg> 문자열      JJ.tripColor("sight") → 유형 색 (도넛 · 비율 캡슐도 같은 색)
 * 36×36, 유형 색 바탕 + 아이보리 그림 + 포인트 한 색. 그라데이션 · 입체 효과 없음
 * 새 유형은 TYPES 에 한 줄. 없는 유형은 「기타」 그림과 예비 색을 씀 (같은 유형은 늘 같은 색)
 * 일정 통계 · 수면시간(기상 · 취침)에서만 씀 — 메인 메뉴에는 넣지 않음
 */
window.JJ = window.JJ || {};

(function () {
  const I = "#FFFCF3", N = "#1E3859", Y = "#F8DA85";
  const TYPES = {
    sight: ["#3975A5", `<path fill="${I}" d="M9 13.5A2.5 2.5 0 0 1 11.5 11h2.1l1.2-1.9c.3-.5.8-.8 1.4-.8h3.6c.6 0 1.1.3 1.4.8l1.2 1.9h2.1a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 9 23.5z"/><circle cx="18" cy="18.3" r="4.7" fill="#3975A5"/><circle cx="18" cy="18.3" r="2.7" fill="${Y}"/><circle cx="24" cy="14" r="1" fill="#3975A5"/>`],
    transit: ["#58B1A7", `<path fill="${I}" d="M10.5 12a4.5 4.5 0 0 1 4.5-4.5h6a4.5 4.5 0 0 1 4.5 4.5v9a4 4 0 0 1-4 4h-7a4 4 0 0 1-4-4z"/><path fill="#58B1A7" d="M13 12.5c0-.8.7-1.5 1.5-1.5h7c.8 0 1.5.7 1.5 1.5V17H13z"/><circle cx="14.7" cy="21" r="1.4" fill="${Y}"/><circle cx="21.3" cy="21" r="1.4" fill="${Y}"/><path stroke="${I}" stroke-width="2" stroke-linecap="round" d="M14.2 25.8l-2 2.7M21.8 25.8l2 2.7"/>`],
    meal: ["#F5C34F", `<circle cx="18" cy="18" r="6.8" fill="${I}"/><circle cx="18" cy="18" r="4.2" fill="#FBE6AE"/><path stroke="${N}" stroke-width="1.8" stroke-linecap="round" fill="none" d="M7.5 9v4.5a1.7 1.7 0 0 0 3.4 0V9M9.2 9v18"/><path fill="${N}" d="M26.2 8.8c2 1 2.8 3.6 2.8 6.2 0 1.9-.5 3.2-1.4 3.9v7.2a.9.9 0 0 1-1.8 0V9c0-.2.2-.3.4-.2z"/>`],
    cafe: ["#B98E6C", `<path fill="${I}" d="M9.5 14.5h14.5v7a5.5 5.5 0 0 1-5.5 5.5H15a5.5 5.5 0 0 1-5.5-5.5z"/><path fill="none" stroke="${I}" stroke-width="2" d="M24 16.5h1.5a2.7 2.7 0 0 1 0 5.5H24"/><path fill="#8C6446" d="M11.5 16.3h10.5v1.9H11.5z"/><path fill="none" stroke="${Y}" stroke-width="1.8" stroke-linecap="round" d="M14 8.5c-1 1.2 1 2 0 3.4M19 8.5c-1 1.2 1 2 0 3.4"/>`],
    rest: ["#8EBDA1", `<path fill="${I}" d="M11.5 18.5V13A4.5 4.5 0 0 1 16 8.5h4a4.5 4.5 0 0 1 4.5 4.5v5.5z"/><path fill="${Y}" d="M12.5 17.5h11v5.5h-11z"/><path fill="${I}" d="M8 18.5a2.4 2.4 0 0 1 4.8 0V21h10.4v-2.5a2.4 2.4 0 0 1 4.8 0V24a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2z"/><path stroke="${N}" stroke-width="2" stroke-linecap="round" d="M12 26.5v1.8M24 26.5v1.8"/>`],
    sleep: ["#56619B", `<path fill="${Y}" d="M21.6 24.9A9.6 9.6 0 0 1 15.4 8.2a10 10 0 1 0 12.1 13.6 9.5 9.5 0 0 1-5.9 3.1z"/><path fill="${I}" d="M23.5 8.5l1.1 2.6 2.6 1.1-2.6 1.1-1.1 2.6-1.1-2.6-2.6-1.1 2.6-1.1z"/><circle cx="20" cy="18.4" r="1.1" fill="${I}"/>`],
    shop: ["#B79BC8", `<path fill="${I}" d="M10.8 13.5h14.4c.6 0 1.1.4 1.2 1l1.2 11a1.5 1.5 0 0 1-1.5 1.7H9.9a1.5 1.5 0 0 1-1.5-1.7l1.2-11c.1-.6.6-1 1.2-1z"/><path fill="none" stroke="${N}" stroke-width="1.8" stroke-linecap="round" d="M14 16.5v-4a4 4 0 0 1 8 0v4"/><path fill="${Y}" d="M9 20.5h18l.3 2.8H8.7z"/>`],
    stay: ["#D99A85", `<path fill="${I}" d="M11 9.5c0-.8.7-1.5 1.5-1.5h11c.8 0 1.5.7 1.5 1.5V28H11z"/><path fill="#D99A85" d="M13.5 11h3v2.6h-3zM19.5 11h3v2.6h-3zM13.5 16h3v2.6h-3zM19.5 16h3v2.6h-3z"/><path fill="${N}" d="M15.8 22.5a2.2 2.2 0 0 1 4.4 0V28h-4.4z"/><path fill="${Y}" d="M8.5 27h19v1.8h-19z"/>`],
    activity: ["#E6A057", `<path fill="${I}" d="M8 13.5A1.5 1.5 0 0 1 9.5 12h17a1.5 1.5 0 0 1 1.5 1.5V16a2.2 2.2 0 0 0 0 4.2v2.5a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 8 22.7v-2.5A2.2 2.2 0 0 0 8 16z"/><path fill="${Y}" stroke="${N}" stroke-width=".9" stroke-linejoin="round" d="M18 13.6l1.4 2.9 3.2.4-2.3 2.2.6 3.2-2.9-1.6-2.9 1.6.6-3.2-2.3-2.2 3.2-.4z"/>`],
    etc: ["#A3AFBA", `<rect x="8.2" y="8.2" width="9.4" height="9.4" rx="1.8" fill="${Y}"/><rect x="18.4" y="8.2" width="9.4" height="9.4" rx="1.8" fill="${I}"/><rect x="18.4" y="18.4" width="9.4" height="9.4" rx="1.8" fill="#58B1A7"/><rect x="8.2" y="18.4" width="9.4" height="9.4" rx="1.8" fill="#D99A85"/><circle cx="18.7" cy="12.9" r="2.1" fill="${Y}"/><circle cx="23.1" cy="18.7" r="2.1" fill="${I}"/><circle cx="17.3" cy="23.1" r="2.1" fill="#58B1A7"/><circle cx="12.9" cy="17.3" r="2.1" fill="#D99A85"/>`],
  };
  const SPARE = ["#7F9CC4", "#C9A86A", "#7FB5C4", "#C48F9D", "#9AA87A"]; // 새로 생긴 유형의 예비 색
  const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const svg = (inner, size, vb) => `<svg class="trip-ic" viewBox="0 0 ${vb} ${vb}" width="${size}" height="${size}" aria-hidden="true">${inner}</svg>`;

  JJ.tripColor = (k) => (TYPES[k] ? TYPES[k][0] : SPARE[hash(k) % SPARE.length]);
  JJ.tripIcon = (k, size) => {
    if (k === "total") { // 전체 일정 시간: 달력 + 시계
      return svg(`<circle cx="48" cy="48" r="46" fill="#FDF1CF"/><rect x="23" y="27" width="46" height="43" rx="7" fill="#FFFCF3" stroke="${N}" stroke-width="3"/><path fill="#3975A5" d="M24.5 34a5.5 5.5 0 0 1 5.5-5.5h32a5.5 5.5 0 0 1 5.5 5.5v6.5h-43z"/><path stroke="${N}" stroke-width="3.5" stroke-linecap="round" d="M34 22.5v8M58 22.5v8"/><path fill="#C9D6E2" d="M31 47h6v5h-6zM43 47h6v5h-6zM31 57h6v5h-6zM43 57h6v5h-6z"/><circle cx="65" cy="64" r="14" fill="${Y}" stroke="${N}" stroke-width="3"/><path fill="none" stroke="${N}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M65 56v8.5l5.5 3"/>`, size, 96);
    }
    if (k === "wake") return svg(`<rect width="36" height="36" rx="10" fill="#FBE3A0"/><circle cx="18" cy="18" r="6.2" fill="#F2A93B"/><path stroke="#F2A93B" stroke-width="2.4" stroke-linecap="round" d="M18 6.200v2.600M18 27.200v2.600M6.200 18h2.600M27.200 18h2.600M9.700 9.700l1.800 1.800M24.500 24.500l1.800 1.800M26.300 9.700l-1.800 1.800M11.500 24.500l-1.800 1.800"/>`, size, 36);
    if (k === "bed") k = "sleep"; // 취침 = 달과 별
    return svg(`<rect width="36" height="36" rx="10" fill="${JJ.tripColor(k)}"/>${(TYPES[k] || TYPES.etc)[1]}`, size, 36);
  };
})();
