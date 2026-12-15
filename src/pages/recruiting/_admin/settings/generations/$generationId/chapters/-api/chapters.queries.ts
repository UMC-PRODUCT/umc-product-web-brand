import { queryOptions, skipToken } from "@tanstack/react-query"

import { chapterApi } from "@/api/chapter.api"

// 직책 ID는 사용자 세션 동안 바뀌지 않으므로 키에 넣지 않는다 (학교 관리와 같은 기준)
export const chapterKeys = {
  all: ["chapters"] as const,
  list: (generationId: string) =>
    [...chapterKeys.all, "list", generationId] as const,
}

// 내 정보가 아직 없어 challengerRoleId가 undefined일 때는 요청하지 않는다
export const chaptersQuery = (
  generationId: string,
  challengerRoleId: string | null | undefined,
) =>
  queryOptions({
    queryKey: chapterKeys.list(generationId),
    queryFn:
      challengerRoleId === undefined
        ? skipToken
        : () => chapterApi.list(generationId, challengerRoleId),
  })
