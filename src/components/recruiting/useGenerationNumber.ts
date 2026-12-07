import { useQuery } from "@tanstack/react-query"

import { generationListQuery } from "@/api/generation.queries"
import { myInfoQuery } from "@/api/member.queries"

// 선택한 기수(gisuId)의 기수 번호("11"). 내 정보의 현재 기수를 먼저 보고, 아니면 기수 목록에서 찾는다.
// 둘 다 없으면 빈 문자열이다. 기수 API가 생기면 이 훅만 바꾼다
export function useGenerationNumber(generationId: string): string {
  const { data: me } = useQuery(myInfoQuery())
  const { data: generations } = useQuery(generationListQuery())
  const current = me?.currentGisuMemberInfo
  if (current && current.gisuId === generationId) return current.generation
  return generations?.find((item) => item.id === generationId)?.generation ?? ""
}
