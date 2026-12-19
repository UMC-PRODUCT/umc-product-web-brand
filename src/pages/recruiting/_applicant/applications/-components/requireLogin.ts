import { redirect } from "@tanstack/react-router"

// 본인 지원 내역은 로그인해야 볼 수 있다. 토큰이 없으면 로그인 화면으로 보낸다.
// beforeLoad는 코드 분할되지 않아 SSO 패키지를 여기서 불러온다
export async function requireLogin({
  location,
}: {
  location: { pathname: string }
}) {
  const { hasStoredSsoTokenSafely } = await import("@/auth/sso-client")
  if (!hasStoredSsoTokenSafely()) {
    throw redirect({
      to: "/login",
      search: { redirect: location.pathname },
      replace: true,
    })
  }
}
