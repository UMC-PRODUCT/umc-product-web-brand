import { useId } from "react"

import {
  type AdminNoticeChapter,
  type AdminNoticeSummary,
} from "@/api/adminNotice.types"

import { ManagedNoticeItem } from "./ManagedNoticeItem"
import { type NoticeAction } from "./NoticeActionMenu"
import { sortNotices } from "./sortNotices"

export const EMPTY_NOTICE_MESSAGE = "등록된 모집 공고가 없습니다."

interface NoticeChapterSectionProps {
  chapter: AdminNoticeChapter
  onOpenNotice: (notice: AdminNoticeSummary) => void
  canManageNotice: (notice: AdminNoticeSummary) => boolean
  onNoticeAction: (action: NoticeAction, notice: AdminNoticeSummary) => void
}

export function NoticeChapterSection({
  chapter,
  onOpenNotice,
  canManageNotice,
  onNoticeAction,
}: NoticeChapterSectionProps) {
  const headingId = useId()
  const notices = sortNotices(chapter.notices)

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 className="px-4 text-heading-3-semibold text-teal-800" id={headingId}>
        {chapter.chapterName}
      </h2>
      <div className="flex flex-col gap-4 rounded-xl border border-teal-grey-100 bg-white px-3 pt-5 pb-3 shadow-drop-neutral-3">
        <h3 className="px-5 pt-1 text-heading-5-medium text-teal-grey-500">
          모집 공고 목록
        </h3>
        {notices.length === 0 ? (
          <p className="-mt-4 flex h-[140px] items-center justify-center pb-2 text-body-2-medium text-teal-grey-400">
            {EMPTY_NOTICE_MESSAGE}
          </p>
        ) : (
          <ul className="flex flex-col">
            {notices.map((notice) => (
              <li
                className="border-teal-grey-100 border-b last:border-b-0"
                key={notice.noticeId}
              >
                <ManagedNoticeItem
                  notice={notice}
                  onAction={
                    canManageNotice(notice) ? onNoticeAction : undefined
                  }
                  onOpen={onOpenNotice}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
