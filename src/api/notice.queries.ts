import { queryOptions } from "@tanstack/react-query"

import { getClosedNotices, getOpenNotices } from "./notice.api"

export const noticeKeys = {
  all: ["notice"] as const,
  open: () => [...noticeKeys.all, "open"] as const,
  closed: () => [...noticeKeys.all, "closed"] as const,
}

export const openNoticesQuery = () =>
  queryOptions({
    queryKey: noticeKeys.open(),
    queryFn: getOpenNotices,
  })

export const closedNoticesQuery = () =>
  queryOptions({
    queryKey: noticeKeys.closed(),
    queryFn: getClosedNotices,
  })
