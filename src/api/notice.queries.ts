import { keepPreviousData, queryOptions } from "@tanstack/react-query"

import {
  getApplyStatus,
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
  applyStatus: (noticeId: string) =>
    [...noticeKeys.all, "apply-status", noticeId] as const,
}

// 지원서를 쓰는 동안 다시 조회하면, 실패하거나 마감됐을 때 화면이 바뀌어 작성한 내용이 사라진다.
// 창을 오가거나 네트워크가 다시 붙어도 조회하지 않고, 화면에 새로 들어올 때만 조회한다
export const KEEP_WHILE_WRITING = {
  refetchOnWindowFocus: false,
  refetchOnReconnect: false,
} as const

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
    select: ({ notice }) => notice,
  })

export const closedNoticesQuery = () =>
  queryOptions({
    queryKey: noticeKeys.closed(),
    queryFn: getClosedNotices,
    select: ({ notices }) => notices,
  })

export const noticeDetailQuery = (noticeId: string) =>
  queryOptions({
    queryKey: noticeKeys.detail(noticeId),
    queryFn: () => getNotice(noticeId),
    ...KEEP_WHILE_WRITING,
  })

// 지원하기 화면에 들어올 때마다 서버 상태를 다시 확인한다
export const applyStatusQuery = (noticeId: string) =>
  queryOptions({
    queryKey: noticeKeys.applyStatus(noticeId),
    queryFn: () => getApplyStatus(noticeId),
    staleTime: 0,
    gcTime: 0,
    ...KEEP_WHILE_WRITING,
  })
