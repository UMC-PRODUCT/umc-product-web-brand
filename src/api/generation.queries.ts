import { queryOptions } from "@tanstack/react-query"

import { generationApi } from "./generation.api"
import { type Generation } from "./generation.types"

// 기수 목록은 기수 설정, 새 기수 생성, 기수 관리 화면과 설정 사이드바가 함께 쓰므로 src/api에 둔다
export const generationKeys = {
  all: ["generation"] as const,
  list: () => [...generationKeys.all, "list"] as const,
}

export const generationListQuery = () =>
  queryOptions({ queryKey: generationKeys.list(), queryFn: generationApi.list })

// 기수 입력칸 아래 안내("현재 마지막 기수는 11기예요.")에 쓰는 가장 큰 기수 번호. 기수가 없으면 빈 문자열
export function getLastGeneration(generations: Generation[]): string {
  const numbers = generations.map((item) => Number(item.generation))
  return numbers.length > 0 ? String(Math.max(...numbers)) : ""
}
