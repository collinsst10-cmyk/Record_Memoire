/**
 * 합친 메뉴의 화면 안 탭 (사용자 요청 2026-12-05 「가족에 마지 넣고, 이야기 · 일기 합치자」)
 * - 우리의 일기 = 일기장(전체개요 · 달력 · 모아보기) + 앨범(#story, 예전 「우리의 이야기」 — 2026-12-05 앨범으로 바꿈) + 우리 사이(#us, 두 사람 검사 2026-12-28)
 * - 가족일기   = 가족일기(전체개요 · 가족 이야기 · 사진첩) + 마지
 * 주소 · 데이터는 그대로이고, 같은 탭 줄을 각 화면 위에 보여 줄 뿐입니다.
 * 일기장 · 가족일기 화면은 자기 탭 뒤에 extra() 만 붙이고, 우리의 이야기 · 마지 화면은 strip() 으로 탭 줄 전체를 그립니다.
 * (일기장 · 가족일기의 기본 탭이 바뀌면 아래 BASE 도 같이 고칠 것)
 */
window.JJ = window.JJ || {};
JJ.menuTabs = (function () {
  const GROUPS = {
    diary: {
      label: "우리의 일기 메뉴",
      base: [["overview", "전체개요", "#/diary"], ["calendar", "달력", "#/diary/calendar"], ["list", "모아보기", "#/diary/list"]],
      extra: [["story", "앨범", "#/story"], ["us", "우리 사이", "#/us"]],
    },
    family: {
      label: "가족일기 메뉴",
      base: [["overview", "전체개요", "#/family"], ["stories", "가족 이야기", "#/family/stories"], ["album", "사진첩", "#/family/album"]],
      extra: [["maji", "마지", "#/maji"]],
    },
  };
  const link = ([k, l, h], on) => `<a class="fam-tab${k === on ? " is-active" : ""}" href="${h}"${k === on ? ' aria-current="page"' : ""}>${l}</a>`;
  // 일기장 · 가족일기 탭 줄 끝에 붙이는 링크
  const extra = (group) => GROUPS[group].extra.map((t) => link(t, "")).join("");
  // 우리의 이야기 · 마지 화면 맨 위의 탭 줄 (밑줄 위치는 아래 jj:route 에서)
  const strip = (group, on) => {
    const g = GROUPS[group];
    return `<div class="container menu-tabs" data-menu-tabs data-pg-tabs><nav class="fam-tabs" aria-label="${g.label}">${g.base.concat(g.extra).map((t) => link(t, on)).join("")}<i class="fam-tabs__line" aria-hidden="true"></i></nav></div>`;
  };
  const place = () => {
    document.querySelectorAll("[data-menu-tabs] .fam-tabs").forEach((nav) => {
      const a = nav.querySelector(".fam-tab.is-active"), bar = nav.querySelector(".fam-tabs__line");
      if (a && bar) { bar.style.left = a.offsetLeft + "px"; bar.style.width = a.offsetWidth + "px"; }
    });
  };
  document.addEventListener("jj:route", place);
  window.addEventListener("resize", place);
  if (document.fonts) document.fonts.ready.then(place);
  return { extra, strip };
})();
