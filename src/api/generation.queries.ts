import { queryOptions, skipToken } from "@tanstack/react-query"

import { selectChallengerRoleId } from "./challengerRole"
import { generationApi } from "./generation.api"
import { type Generation } from "./generation.types"
import { type MyInfo } from "./member.types"

// 기수 목록·생성은 특정 기수에 대한 요청이 아니므로 활성 기수 ID로 직책 ID를 고른다.
// 활성 기수 정보가 없어도 슈퍼 관리자면 null(통과), 아니면 null(서버 403)로 내려간다
export function selectGenerationListRoleId(me: MyInfo): string | null {
  return selectChallengerRoleId(me, me.currentGisuMemberInfo?.gisuId ?? "")
}

// 기수 목록은 기수 설정, 새 기수 생성, 기수 관리 화면과 설정 사이드바가 함께 쓰므로 src/api에 둔다
export const generationKeys = {
  all: ["generation"] as const,
  list: (challengerRoleId: string | null | undefined) =>
    [...generationKeys.all, "list", challengerRoleId] as const,
}

// 내 정보가 아직 없어 challengerRoleId가 undefined일 때는 요청하지 않는다
export const generationListQuery = (
  challengerRoleId: string | null | undefined,
) =>
  queryOptions({
    queryKey: generationKeys.list(challengerRoleId),
    queryFn:
      challengerRoleId === undefined
        ? skipToken
        : () => generationApi.list(challengerRoleId),
  })

// 기수 입력칸 아래 안내("현재 마지막 기수는 11기예요.")에 쓰는 가장 큰 기수 번호. 기수가 없으면 빈 문자열
export function getLastGeneration(generations: Generation[]): string {
  const numbers = generations.map((item) => Number(item.generation))
  return numbers.length > 0 ? String(Math.max(...numbers)) : ""
}
