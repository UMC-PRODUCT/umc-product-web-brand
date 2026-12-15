import { MoreVerticalIcon } from "@umc-product/icons"
import { IconButton, Menu } from "@umc-product/react"

import { type AdminNoticeSummary } from "@/api/adminNotice.types"

export type NoticeAction = "close" | "edit" | "delete"

interface NoticeActionMenuProps {
  notice: AdminNoticeSummary
  onSelect: (action: NoticeAction, notice: AdminNoticeSummary) => void
}

export function NoticeActionMenu({ notice, onSelect }: NoticeActionMenuProps) {
  return (
    <Menu
      align="end"
      items={[
        {
          label: "모집 마감",
          disabled: notice.status === "CLOSED",
          onClick: () => onSelect("close", notice),
        },
        { label: "수정하기", onClick: () => onSelect("edit", notice) },
        {
          label: <span className="text-red-500">삭제</span>,
          onClick: () => onSelect("delete", notice),
        },
      ]}
      trigger={
        <IconButton
          aria-label={`${notice.title} 관리 메뉴`}
          className="[--umc-icon-button-bg:transparent]"
          color="neutral"
          icon={<MoreVerticalIcon />}
          size="lg"
          variant="weak"
        />
      }
    />
  )
}
