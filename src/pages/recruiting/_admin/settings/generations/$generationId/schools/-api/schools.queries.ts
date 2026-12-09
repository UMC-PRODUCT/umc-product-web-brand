import { queryOptions } from "@tanstack/react-query"

import { schoolApi } from "@/api/school.api"

export const schoolKeys = {
  all: ["schools"] as const,
  list: (generationId: string) =>
    [...schoolKeys.all, "list", generationId] as const,
  detail: (generationId: string, schoolId: string) =>
    [...schoolKeys.all, "detail", generationId, schoolId] as const,
}

export const schoolsQuery = (generationId: string) =>
  queryOptions({
    queryKey: schoolKeys.list(generationId),
    queryFn: () => schoolApi.list(generationId),
  })

export const schoolDetailQuery = (generationId: string, schoolId: string) =>
  queryOptions({
    queryKey: schoolKeys.detail(generationId, schoolId),
    queryFn: () => schoolApi.detail(generationId, schoolId),
    // 없는 학교 ID로 들어왔을 때 재시도 없이 바로 미발견 안내를 보여 준다
    retry: false,
  })
