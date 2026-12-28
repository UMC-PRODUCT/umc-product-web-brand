import { queryOptions } from "@tanstack/react-query"

import { getApplicationForm } from "./application.api"
import { KEEP_WHILE_WRITING } from "./notice.queries"

export const applicationKeys = {
  all: ["application"] as const,
  form: (noticeId: string) =>
    [...applicationKeys.all, "form", noticeId] as const,
}

export const applicationFormQuery = (noticeId: string) =>
  queryOptions({
    queryKey: applicationKeys.form(noticeId),
    queryFn: () => getApplicationForm(noticeId),
    ...KEEP_WHILE_WRITING,
  })
