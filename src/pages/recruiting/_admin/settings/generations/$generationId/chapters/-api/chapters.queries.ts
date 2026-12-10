import { queryOptions } from "@tanstack/react-query"

import { chapterApi } from "@/api/chapter.api"

export const chapterKeys = {
  all: ["chapters"] as const,
  list: (generationId: string) =>
    [...chapterKeys.all, "list", generationId] as const,
}

export const chaptersQuery = (generationId: string) =>
  queryOptions({
    queryKey: chapterKeys.list(generationId),
    queryFn: () => chapterApi.list(generationId),
  })
