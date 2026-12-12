import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"

import {
  generationListQuery,
  selectGenerationListRoleId,
} from "@/api/generation.queries"
import { usePendingDeletedGenerationIds } from "@/api/generationDeleteQueue"
import { myInfoQuery } from "@/api/member.queries"

// 내 정보에서 활성 기수의 직책 ID를 골라 기수 목록을 조회한다.
// 내 정보를 아직 받지 못했으면 challengerRoleId가 undefined라 목록 요청을 건너뛴다.
// 삭제를 기다리는 기수(되돌리기 토스트가 떠 있는 기수)는 다시 조회돼도 목록에서 숨긴다
export function useGenerationList() {
  const { data: me } = useQuery(myInfoQuery())
  const challengerRoleId = me ? selectGenerationListRoleId(me) : undefined
  const query = useQuery(generationListQuery(challengerRoleId))
  const pendingDeletedIds = usePendingDeletedGenerationIds()
  const data = useMemo(
    () =>
      pendingDeletedIds.size === 0
        ? query.data
        : query.data?.filter((item) => !pendingDeletedIds.has(item.id)),
    [query.data, pendingDeletedIds],
  )

  return {
    ...query,
    data,
    me,
    challengerRoleId,
  }
}
