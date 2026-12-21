import { FormChoiceList, FormQuestion } from "@umc-product/react"

import { type ChallengerTrack } from "@/api/applicationForm.types"
import { cn } from "@/utils/cn"

import { FIRST_CHOICE_QUESTION_ID } from "./applicationSteps"
import { getQuestionElementId } from "./questionFocus"
import { getTrackLabel } from "./trackLabels"

import "./readOnlyAnswer.css"

export const PART_CHOICE_TITLE = "희망 파트"

interface PartChoiceFieldProps {
  // 양식의 파트 섹션에서 만든 선택지
  parts: readonly ChallengerTrack[]
  value: ChallengerTrack | null
  onValueChange?: (value: ChallengerTrack) => void
  number: string
  readOnly?: boolean
  invalid?: boolean
}

// 희망 파트(firstChoice) 선택. 양식 문항이 아니라 제출 요청의 firstChoice로 보낸다.
// Figma 2188:296047 01 희망 파트: 필수, 단일 선택
export function PartChoiceField({
  parts,
  value,
  onValueChange,
  number,
  readOnly = false,
  invalid = false,
}: PartChoiceFieldProps) {
  return (
    <div
      className="scroll-mt-[120px] outline-none"
      // 읽기 전용이면 선택지의 focus 변화를 끈다(readOnlyAnswer.css)
      data-read-only-answer={readOnly ? "" : undefined}
      id={getQuestionElementId(FIRST_CHOICE_QUESTION_ID)}
      tabIndex={-1}
    >
      <FormQuestion
        number={number}
        readOnly={readOnly}
        required
        title={PART_CHOICE_TITLE}
      >
        <FormChoiceList
          className={cn(invalid && "border-error-strong-500")}
          onValueChange={(next) => onValueChange?.(next as ChallengerTrack)}
          options={parts.map((part) => ({
            value: part,
            label: getTrackLabel(part),
          }))}
          type="single"
          value={value}
        />
      </FormQuestion>
    </div>
  )
}
