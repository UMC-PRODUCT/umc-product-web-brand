import { queryOptions } from "@tanstack/react-query"

import { questionTemplateApi } from "./questionTemplate.api"

export const questionTemplateQuery = (gisuId: string) =>
  queryOptions({
    queryKey: ["questionTemplate", gisuId] as const,
    queryFn: () => questionTemplateApi.get(gisuId),
    refetchOnWindowFocus: false,
  })
