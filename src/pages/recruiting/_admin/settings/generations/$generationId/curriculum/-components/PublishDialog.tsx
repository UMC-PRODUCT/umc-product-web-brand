import { CheckIcon } from "@umc-product/icons"
import { Dialog } from "@umc-product/react"

import { CurriculumTimestamp } from "./CurriculumTimestamp"

export const PUBLISH_DIALOG_TITLE = "커리큘럼을 게시하시겠어요?"

interface PublishDialogProps {
  open: boolean
  lastPublishedAt: string | null
  updatedAt: string | null
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function PublishDialog({
  open,
  lastPublishedAt,
  updatedAt,
  onOpenChange,
  onConfirm,
}: PublishDialogProps) {
  const hasTimestamps = lastPublishedAt !== null || updatedAt !== null

  return (
    <Dialog
      cancelLabel="취소"
      confirmLabel="게시하기"
      description={
        <>
          게시한 내용은 다음날 00:00에 반영돼요.
          <br />
          게시하기 전에 변경 사항을 다시 한번 확인해 주세요.
        </>
      }
      icon={<CheckIcon />}
      onConfirm={onConfirm}
      onOpenChange={onOpenChange}
      open={open}
      title={PUBLISH_DIALOG_TITLE}
    >
      {hasTimestamps && (
        <div className="flex gap-6 rounded-xl bg-teal-grey-75 px-3 py-2">
          {lastPublishedAt && (
            <CurriculumTimestamp label="Before" value={lastPublishedAt} />
          )}
          {updatedAt && (
            <CurriculumTimestamp highlighted label="After" value={updatedAt} />
          )}
        </div>
      )}
    </Dialog>
  )
}
