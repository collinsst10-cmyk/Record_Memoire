/**
 * 찾을 수 없는 페이지
 */
JJ.views.notFound = {
  title: "페이지를 찾을 수 없음",
  nav: "",
  render() {
    return `
      <section class="container container--narrow not-found">
        <span class="overline">404</span>
        <h1 class="page-head__title">이 페이지는 아직 기록되지 않았어요</h1>
        <p class="page-head__desc">주소가 바뀌었거나 아직 만들어지지 않은 기록일 수 있습니다.</p>
        <div class="hero__actions">
          <a class="btn btn--primary" href="#/">홈으로</a>
          <a class="btn btn--secondary" href="#/memories">우리의 추억 보기</a>
        </div>
      </section>
    `;
  },
};
