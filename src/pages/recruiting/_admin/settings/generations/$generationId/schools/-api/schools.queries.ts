import { queryOptions } from "@tanstack/react-query"

import { schoolApi } from "@/api/school.api"

export const schoolKeys = {
  all: ["schools"] as const,
  list: (generationId: string) =>
    [...schoolKeys.all, "list", generationId] as const,
}

export const schoolsQuery = (generationId: string) =>
  queryOptions({
    queryKey: schoolKeys.list(generationId),
    queryFn: () => schoolApi.list(generationId),
  })
