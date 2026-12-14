import { useQuery } from "@tanstack/react-query"

import {
  generationListQuery,
  selectGenerationListRoleId,
} from "@/api/generation.queries"
import { myInfoQuery } from "@/api/member.queries"

// 내 정보에서 활성 기수의 직책 ID를 골라 기수 목록을 조회한다.
// 내 정보를 아직 받지 못했으면 challengerRoleId가 undefined라 목록 요청을 건너뛴다
export function useGenerationList() {
  const { data: me } = useQuery(myInfoQuery())
  const challengerRoleId = me ? selectGenerationListRoleId(me) : undefined
  const query = useQuery(generationListQuery(challengerRoleId))

  return {
    ...query,
    me,
    challengerRoleId,
  }
}
