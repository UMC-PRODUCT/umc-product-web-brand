import { WarningTriangleIcon } from "@umc-product/icons"
import { Dialog } from "@umc-product/react"
import { type ReactNode } from "react"

import { type AdminNoticeSummary } from "@/api/adminNotice.types"

export type NoticeConfirmKind = "close" | "delete"

const CONFIRM_COPY: Record<
  NoticeConfirmKind,
  { title: string; description: ReactNode; confirmLabel: string }
> = {
  close: {
    title: "모집 공고를 마감 처리하시겠어요?",
    description: (
      <>
        마감 처리된 공고는 모집이 종료된 상태로 변경되며,
        <br />더 이상 지원을 받지 않아요.
      </>
    ),
    confirmLabel: "마감 처리하기",
  },
  delete: {
    title: "모집 공고를 삭제하시겠어요?",
    description: (
      <>
        삭제한 모집 공고는 복구할 수 없어요.
        <br />
        삭제하기 전에 다시 한번 확인해 주세요.
      </>
    ),
    confirmLabel: "삭제하기",
  },
}

export interface NoticeConfirmTarget {
  kind: NoticeConfirmKind
  notice: AdminNoticeSummary
}

interface NoticeConfirmDialogProps {
  target: NoticeConfirmTarget | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (target: NoticeConfirmTarget) => void
}

export function NoticeConfirmDialog({
  target,
  open,
  onOpenChange,
  onConfirm,
}: NoticeConfirmDialogProps) {
  const copy = CONFIRM_COPY[target?.kind ?? "close"]

  return (
    <Dialog
      cancelLabel="돌아가기"
      color="error"
      confirmLabel={copy.confirmLabel}
      description={copy.description}
      icon={<WarningTriangleIcon weight="fill" />}
      onConfirm={() => {
        if (target) onConfirm(target)
      }}
      onOpenChange={onOpenChange}
      open={open && target !== null}
      title={copy.title}
    />
  )
}
