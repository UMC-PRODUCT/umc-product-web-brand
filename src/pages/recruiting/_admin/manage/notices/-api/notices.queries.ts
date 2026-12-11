import { queryOptions, skipToken } from "@tanstack/react-query"

import { adminNoticeApi } from "@/api/adminNotice.api"

export const adminNoticeKeys = {
  all: ["admin-notice"] as const,
  chapters: () => [...adminNoticeKeys.all, "chapters"] as const,
  detail: (noticeId: string | null) =>
    [...adminNoticeKeys.all, "detail", noticeId] as const,
}

export const noticeChaptersQuery = () =>
  queryOptions({
    queryKey: adminNoticeKeys.chapters(),
    queryFn: adminNoticeApi.getNoticeChapters,
    refetchOnWindowFocus: false,
  })

export const noticeDetailQuery = (noticeId: string | null) =>
  queryOptions({
    queryKey: adminNoticeKeys.detail(noticeId),
    queryFn:
      noticeId === null ? skipToken : () => adminNoticeApi.getNotice(noticeId),
    refetchOnWindowFocus: false,
  })
