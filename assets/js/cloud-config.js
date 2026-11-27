/**
 * 구글 로그인 + 드라이브 저장 설정
 * ---------------------------------------------------------
 * 두 값이 모두 채워지면: 로그인한 사람만 들어올 수 있고, 기록·사진이 구글 드라이브에 저장됩니다.
 * 비어 있으면: 예시 데이터로 화면만 보여주는 「미리보기 모드」로 동작합니다.
 *
 * 이 두 값은 공개되어도 괜찮은 "주소" 정보입니다.
 * 누가 들어올 수 있는지는 Apps Script 안의 ALLOWED_EMAILS 가 결정합니다.
 * (설정 방법: 구글드라이브_설정_안내.md)
 */
window.JJ_CLOUD = {
  // 구글 클라우드 콘솔 → OAuth 클라이언트 ID (…apps.googleusercontent.com)
  clientId: "483518023329-cjv3rf6erauvlksh9c3ej44hphsdj3lf.apps.googleusercontent.com",

  // Apps Script → 배포 → 웹 앱 URL (https://script.google.com/macros/s/…/exec)
  scriptUrl: "https://script.google.com/macros/s/AKfycbwGkVg-1v1Wt4n1c7-FLnh74YF_rk-swJL2K7XCX5WaPTOUESE6oPX3VFcDTyUyUgtd/exec",
};
