import { useQuery } from "@tanstack/react-query"

import { optionalMyInfoQuery } from "@/api/member.queries"
import { type MyInfo } from "@/api/member.types"
import { hasStoredSsoTokenSafely } from "@/auth/sso-client"

export type ApplicantSession =
  | { status: "checking" }
  | { status: "signed-out" }
  | { status: "signed-in"; me: MyInfo }

// 지원자 화면의 로그인 상태. 헤더와 공고 화면이 같은 기준으로 나뉘도록 함께 쓴다.
// 레이아웃 beforeLoad에서 토큰 갱신을 마쳤으므로 여기서는 내 정보(/member/me) 응답만 기다린다
export function useApplicantSession(): ApplicantSession {
  const { data: me, isPending } = useQuery(optionalMyInfoQuery())

  if (me) return { status: "signed-in", me }
  // 저장된 토큰이 없으면 응답을 기다리지 않고 비로그인으로 본다
  if (isPending && hasStoredSsoTokenSafely()) return { status: "checking" }
  // 내 정보 조회 오류도 비로그인과 같이 다룬다. 시안에 오류 상태가 없고, SSO 세션이 살아 있으면
  // 로그인 버튼이 인증 앱을 거쳐 비밀번호 입력 없이 돌아오므로 다시 시도 역할을 한다
  return { status: "signed-out" }
}
