import { useGenerationList } from "./useGenerationList"

// 선택한 기수(gisuId)의 기수 번호("11"). 기수 목록을 먼저 본다. 기수 관리에서 번호를 고치면 목록이 먼저 바뀌기 때문이다.
// 목록에 없으면 내 정보의 현재 기수를 보고, 둘 다 없으면 빈 문자열이다
export function useGenerationNumber(generationId: string): string {
  const { data: generations, me } = useGenerationList()
  const saved = generations?.find((item) => item.id === generationId)
  if (saved) return saved.generation
  const current = me?.currentGisuMemberInfo
  return current?.gisuId === generationId ? current.generation : ""
}
