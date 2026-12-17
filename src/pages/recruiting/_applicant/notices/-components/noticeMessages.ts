import { type NoticeStatus } from "@/api/notice.types"

export const NOTICE_MESSAGES: Record<
  NoticeStatus,
  Record<"title" | "description" | "empty" | "loading" | "loadError", string>
> = {
  open: {
    title: "진행 중인 공고",
    description: "진행 중인 모집 공고를 확인하고 지원할 수 있어요.",
    empty: "진행 중인 모집 공고가 없어요.",
    loading: "모집 공고를 불러오고 있어요.",
    loadError: "모집 공고를 불러오지 못했어요.",
  },
  closed: {
    title: "마감된 공고",
    description: "마감된 공고를 확인할 수 있어요.",
    empty: "마감된 모집 공고가 없어요.",
    loading: "마감된 공고를 불러오고 있어요.",
    loadError: "마감된 공고를 불러오지 못했어요.",
  },
}
