import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import {
  getClosedNotices,
  getNotice,
  getOpenNotice,
  getPublicNotices,
} from "./notice.api"
import { type NoticeStatus } from "./notice.types"

export const noticeKeys = {
  all: ["notice"] as const,
  public: (status: NoticeStatus, page: number) =>
    [...noticeKeys.all, "public", status, page] as const,
  open: () => [...noticeKeys.all, "open"] as const,
  closed: () => [...noticeKeys.all, "closed"] as const,
  detail: (noticeId: string) =>
    [...noticeKeys.all, "detail", noticeId] as const,
}

export const publicNoticesQuery = (status: NoticeStatus, page: number) =>
  queryOptions({
    queryKey: noticeKeys.public(status, page),
    queryFn: () => getPublicNotices(status, page),
    // 페이지를 넘길 때 다음 목록이 올 때까지 지금 목록을 유지한다
    placeholderData: keepPreviousData,
  })

export const openNoticeQuery = () =>
  queryOptions({
    queryKey: noticeKeys.open(),
    queryFn: getOpenNotice,
  })

export const closedNoticesQuery = () =>
  queryOptions({
    queryKey: noticeKeys.closed(),
    queryFn: getClosedNotices,
  })

export const noticeDetailQuery = (noticeId: string) =>
  queryOptions({
    queryKey: noticeKeys.detail(noticeId),
    queryFn: () => getNotice(noticeId),
  })
