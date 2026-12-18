import { redirect } from "@tanstack/react-router"

// 지원하기 화면의 진입 가드. 로그인하지 않았으면 로그인 뒤 이 화면으로 돌아오게 한다.
// (공고 화면의 지원하기 버튼과 같은 방식)
export async function requireApplicantLogin(location: { href: string }) {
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
