import { Tag } from "@umc-product/react"

import {
  type AdminNoticeStatus,
  type AdminNoticeSummary,
} from "@/api/adminNotice.types"
import { formatNoticePeriod } from "@/pages/recruiting/_applicant/notices/-components/noticeDate"

import { type NoticeAction, NoticeActionMenu } from "./NoticeActionMenu"

const STATUS_LABEL: Record<AdminNoticeStatus, string> = {
  OPEN: "모집 중",
  CLOSED: "모집 마감",
}

const STATUS_TAG_COLOR = { OPEN: "brand", CLOSED: "neutral" } as const

interface ManagedNoticeItemProps {
  notice: AdminNoticeSummary
  onOpen: (notice: AdminNoticeSummary) => void
  onAction?: (action: NoticeAction, notice: AdminNoticeSummary) => void
}

export function ManagedNoticeItem({
  notice,
  onOpen,
  onAction,
}: ManagedNoticeItemProps) {
  return (
    <div className="flex items-center gap-2 pr-5">
      <button
        className="group flex min-w-0 flex-1 items-start gap-[14px] py-[18px] pl-5 text-left"
        onClick={() => onOpen(notice)}
        type="button"
      >
        <Tag
          className="min-w-[58px] justify-center"
          color={STATUS_TAG_COLOR[notice.status]}
          size="sm"
          variant="weak"
        >
          {STATUS_LABEL[notice.status]}
        </Tag>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-body-1-semibold text-teal-grey-800 group-hover:text-teal-800">
            {notice.title}
            {notice.round !== null && (
              <span className="font-normal text-teal-grey-500">
                {` ${notice.round}차`}
              </span>
            )}
          </span>
          <span className="font-normal text-[13px] text-teal-grey-400 leading-[1.5]">
            {formatNoticePeriod(notice.startAt, notice.endAt)}
          </span>
        </span>
      </button>
      {onAction && <NoticeActionMenu notice={notice} onSelect={onAction} />}
    </div>
  )
}
