import { queryOptions } from "@tanstack/react-query"

import { getApplicationForm } from "./application.api"

export const applicationKeys = {
  all: ["application"] as const,
  form: (noticeId: string) =>
    [...applicationKeys.all, "form", noticeId] as const,
}

export const applicationFormQuery = (noticeId: string) =>
  queryOptions({
    queryKey: applicationKeys.form(noticeId),
    queryFn: () => getApplicationForm(noticeId),
  })
