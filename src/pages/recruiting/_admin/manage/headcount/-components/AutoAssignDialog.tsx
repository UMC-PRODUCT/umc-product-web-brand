import { Dialog } from "@umc-product/react"

interface AutoAssignDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

export function AutoAssignDialog({
  open,
  onOpenChange,
  onConfirm,
}: AutoAssignDialogProps) {
  return (
    <Dialog
      cancelLabel="돌아가기"
      confirmLabel="자동 배정하기"
      description="지원자 현황에 따라 실시간으로 PM : Design : PE = 1 : 1 : 5 비율로 자동 배정돼요. 이후 지부 상황에 맞게 직접 수정할 수 있어요."
      onConfirm={onConfirm}
      onOpenChange={onOpenChange}
      open={open}
      title="자동 배정을 하시겠어요?"
    />
  )
}
