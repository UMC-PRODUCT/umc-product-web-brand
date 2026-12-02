import { Button, Tooltip } from "@umc-product/react"
import { type ReactNode, useId } from "react"

import { SectionCard } from "./SectionCard"

interface QuotaSectionProps {
  description: string
  actions: ReactNode
  children: ReactNode
}

export function QuotaSection({
  description,
  actions,
  children,
}: QuotaSectionProps) {
  const titleId = useId()

  return (
    <SectionCard aria-labelledby={titleId}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-4">
            <h2
              className="text-heading-4-semibold text-teal-grey-800"
              id={titleId}
            >
              학교별 파트 TO
            </h2>
            <div className="flex shrink-0 items-center gap-2">{actions}</div>
          </div>
          <p className="text-body-3-medium text-teal-grey-600">{description}</p>
        </div>
        <div className="flex flex-col gap-6">{children}</div>
      </div>
    </SectionCard>
  )
}

const AUTO_ASSIGN_RATIO = "PM : 디자인 : PE = 1 : 1 : 5"
const AUTO_ASSIGN_BASIS = "각 학교 실제 지원자 수를 기준으로"
const AUTO_ASSIGN_RESULT = "로 모집 인원을 자동 계산해요."
const AUTO_ASSIGN_PURPOSE =
  "학교 간 형평성을 위해 지부장이 기준을 잡는 기능이에요."

const AUTO_ASSIGN_GUIDE = (
  <>
    {AUTO_ASSIGN_BASIS}
    <br />
    <span className="text-teal-600">{AUTO_ASSIGN_RATIO}</span>
    {AUTO_ASSIGN_RESULT}
    <br />
    {AUTO_ASSIGN_PURPOSE}
  </>
)

interface QuotaActionsProps {
  canAutoAssign: boolean
  canSave: boolean
  isAutoAssigning?: boolean
  isSaving?: boolean
  onAutoAssign: () => void
  onSave: () => void
}

export function QuotaActions({
  canAutoAssign,
  canSave,
  isAutoAssigning = false,
  isSaving = false,
  onAutoAssign,
  onSave,
}: QuotaActionsProps) {
  const guideId = useId()

  return (
    <>
      <span className="sr-only" id={guideId}>
        {`${AUTO_ASSIGN_BASIS} ${AUTO_ASSIGN_RATIO}${AUTO_ASSIGN_RESULT} ${AUTO_ASSIGN_PURPOSE}`}
      </span>
      <Tooltip content={AUTO_ASSIGN_GUIDE} mode="light" side="bottom">
        <span className="inline-flex">
          <Button
            aria-describedby={guideId}
            color="white"
            disabled={!canAutoAssign}
            isLoading={isAutoAssigning}
            onClick={onAutoAssign}
            size="xs"
          >
            자동 배정
          </Button>
        </span>
      </Tooltip>
      <Button
        disabled={!canSave}
        isLoading={isSaving}
        onClick={onSave}
        size="xs"
      >
        저장
      </Button>
    </>
  )
}
