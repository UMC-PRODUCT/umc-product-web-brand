import { queryOptions, skipToken } from "@tanstack/react-query"

import { schoolApi } from "@/api/school.api"

// 직책 ID는 사용자 세션 동안 바뀌지 않으므로 키에 넣지 않는다. 화면이 기수 단위로 무효화한다
export const schoolKeys = {
  all: ["schools"] as const,
  list: (generationId: string) =>
    [...schoolKeys.all, "list", generationId] as const,
  detail: (generationId: string, schoolId: string) =>
    [...schoolKeys.all, "detail", generationId, schoolId] as const,
}

// 내 정보가 아직 없어 challengerRoleId가 undefined일 때는 요청하지 않는다
export const schoolsQuery = (
  generationId: string,
  challengerRoleId: string | null | undefined,
) =>
  queryOptions({
    queryKey: schoolKeys.list(generationId),
    queryFn:
      challengerRoleId === undefined
        ? skipToken
        : () => schoolApi.list(generationId, challengerRoleId),
  })

// 내 정보가 아직 없어 challengerRoleId가 undefined일 때는 요청하지 않는다
export const schoolDetailQuery = (
  generationId: string,
  schoolId: string,
  challengerRoleId: string | null | undefined,
) =>
  queryOptions({
    queryKey: schoolKeys.detail(generationId, schoolId),
    queryFn:
      challengerRoleId === undefined
        ? skipToken
        : () => schoolApi.detail(generationId, challengerRoleId, schoolId),
    // 없는 학교 ID로 들어왔을 때 재시도 없이 바로 미발견 안내를 보여 준다
    retry: false,
  })
