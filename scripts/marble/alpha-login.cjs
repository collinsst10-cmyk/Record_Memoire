// 시험 서버 준비: 손님(익명) 로그인 켜기. GOOGLE_APPLICATION_CREDENTIALS 의 열쇠로 한 번 부름(이미 켜져 있으면 그대로)
const { GoogleAuth } = require(require.resolve("google-auth-library", { paths: [process.argv[3]] }));
(async () => {
  const c = await new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/cloud-platform"] }).getClient(), url = `https://identitytoolkit.googleapis.com/admin/v2/projects/${process.argv[2]}/config`;
  const now = (await c.request({ url })).data; if (now.signIn && now.signIn.anonymous && now.signIn.anonymous.enabled) return console.log("손님 로그인: 이미 켜져 있음");
  await c.request({ url: url + "?updateMask=signIn.anonymous.enabled", method: "PATCH", data: { signIn: { anonymous: { enabled: true } } } }); console.log("손님 로그인: 켬");
})().catch((e) => { const d = e.response && e.response.data; console.error("::error::손님 로그인을 켜지 못함: " + ((d && d.error && d.error.message) || e.message)); process.exit(1); });
