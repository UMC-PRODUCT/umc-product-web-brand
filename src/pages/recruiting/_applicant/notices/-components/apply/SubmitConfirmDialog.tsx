import { Dialog, PartTag } from "@umc-product/react"

import { type ChallengerTrack } from "@/api/applicationForm.types"
import { type NoticeDetail } from "@/api/notice.types"

import { NoticeScheduleList } from "../NoticeSchedule"
import { getPartTagPart, getTrackLabel } from "./trackLabels"

export const SUBMIT_CONFIRM_TITLE = "지원서를 제출하시겠어요?"
export const SUBMIT_CONFIRM_DESCRIPTION =
  "모집 일정과 지원 정보를 다시 확인해 주세요.\n제출 후에는 지원서를 수정할 수 없어요."
export const SUBMIT_CONFIRM_CANCEL_LABEL = "닫기"
export const SUBMIT_CONFIRM_LABEL = "제출하기"

interface SubmitConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
  notice: NoticeDetail
  firstChoice: ChallengerTrack | null
}

// Figma 2188:312613 제출 확인 모달: 공고 제목 + 파트 태그 + 모집 일정, 버튼 닫기 / 제출하기
export function SubmitConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
  notice,
  firstChoice,
}: SubmitConfirmDialogProps) {
  const part = firstChoice ? getPartTagPart(firstChoice) : undefined

  return (
    <Dialog
      cancelLabel={SUBMIT_CONFIRM_CANCEL_LABEL}
      // Figma 모달 폭 570(디자인 시스템 기본 430)
      className="[--umc-dialog-width:570px]"
      color="brand"
      confirmLabel={SUBMIT_CONFIRM_LABEL}
      description={
        <span className="whitespace-pre-line">
          {SUBMIT_CONFIRM_DESCRIPTION}
        </span>
      }
      onConfirm={onConfirm}
      onOpenChange={onOpenChange}
      open={open}
      title={SUBMIT_CONFIRM_TITLE}
    >
      {/* Figma 2188:312613 카드: 바탕 Fill/Neutral/Weaker-50, 모서리 16, 여백 20 24 32 24에서 안쪽 테두리 1px을 뺐다 */}
      <div className="flex flex-col gap-(--umc-spacing-gap-32) rounded-(--umc-radius-16) border border-neutral-weaker-100 bg-fill-neutral-weaker-50 px-[23px] pt-[19px] pb-[31px]">
        <div className="flex flex-wrap items-center gap-(--umc-spacing-gap-8)">
          {/* Figma Title/3-Semibold. 같은 텍스트 스타일 유틸이 없어 임의 값으로 쓴다 */}
          <p className="font-semibold text-[18px] text-neutral-strong-800 leading-[1.4]">
            {notice.title}
          </p>
          {firstChoice && part ? (
            <PartTag part={part} size="sm" variant="filled" />
          ) : firstChoice ? (
            <span className="text-body-3-medium text-neutral-medium-600">
              {getTrackLabel(firstChoice)}
            </span>
          ) : null}
        </div>
        <NoticeScheduleList
          labelClassName="text-brand-default-600"
          notice={notice}
        />
      </div>
    </Dialog>
  )
}
