import { useQuery } from "@tanstack/react-query"

import { myInfoQuery } from "@/api/member.queries"

// 선택한 기수(gisuId)의 기수 번호("11"). 기수 목록 API가 아직 없어 내 정보의 현재 기수일 때만 알고,
// 아니면 빈 문자열이다. 기수 API가 생기면 이 훅만 바꾼다
export function useGenerationNumber(generationId: string): string {
  const { data: me } = useQuery(myInfoQuery())
  const current = me?.currentGisuMemberInfo
  return current && current.gisuId === generationId ? current.generation : ""
}
