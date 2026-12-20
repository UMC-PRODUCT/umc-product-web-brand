import { redirect } from "@tanstack/react-router"

// 지원자 화면(지원하기, 내 지원서 상세)의 진입 가드. 로그인하지 않았으면 로그인 뒤 이 화면으로 돌아오게 한다.
// 돌아올 주소는 쿼리와 해시까지 담은 href다
export async function requireApplicantLogin({
  location,
}: {
  location: { href: string }
}) {
  // beforeLoad는 코드 분할되지 않는다. SSO 패키지가 랜딩 첫 번들에 들어가지 않게 여기서 불러온다
  const { hasStoredSsoTokenSafely } = await import("@/auth/sso-client")
  if (!hasStoredSsoTokenSafely()) {
    throw redirect({
      to: "/login",
      search: { redirect: location.href },
      replace: true,
    })
  }
}
