import { type QueryClient } from "@tanstack/react-query"

import { myInfoQuery } from "@/api/member.queries"
import { syncViewerSchoolsIntoMock } from "@/api/viewerSchool.mock"
import { hasStoredSsoToken } from "@/auth/sso-client"

import { checkAdminAccess } from "./admin-access"

// SSO 패키지와 axios를 쓰는 부분. 라우트 beforeLoad는 코드 분할되지 않으므로
// 이 파일은 beforeLoad 안에서 import()로 불러와 랜딩 첫 번들에 넣지 않는다
export function loadAdminAccess(queryClient: QueryClient) {
  return checkAdminAccess({
    hasStoredToken: hasStoredSsoToken,
    // fetchQuery: staleTime(기본 30초) 안에는 캐시를 쓰고, 지나면 다시 받은 뒤 판단한다.
    // ensureQueryData는 만료된 캐시도 그대로 돌려줘 역할이 바뀌어도 새로고침 전까지 반영되지 않는다
    loadMyInfo: async () => {
      const info = await queryClient.fetchQuery(myInfoQuery())
      // 학교 API가 mock인 동안 본인 학교를 mock 목록에 넣어 소속 학교 편집 권한이 보이게 한다
      syncViewerSchoolsIntoMock(info)
      return info
    },
  })
}
