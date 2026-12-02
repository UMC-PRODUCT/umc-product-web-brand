import { type QueryClient } from "@tanstack/react-query"

import { myInfoQuery } from "@/api/member.queries"
import { hasStoredSsoToken } from "@/auth/sso-client"

import { checkAdminAccess } from "./admin-access"

// SSO 패키지와 axios를 쓰는 부분. 라우트 beforeLoad는 코드 분할되지 않으므로
// 이 파일은 beforeLoad 안에서 import()로 불러와 랜딩 첫 번들에 넣지 않는다
export function loadAdminAccess(queryClient: QueryClient) {
  return checkAdminAccess({
    hasStoredToken: hasStoredSsoToken,
    loadMyInfo: () => queryClient.ensureQueryData(myInfoQuery()),
  })
}
