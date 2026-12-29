import {
  FormAttachmentField,
  FormChoiceList,
  TextArea,
  TextFieldBox,
} from "@umc-product/react"

import { type TemplateQuestion } from "@/api/questionTemplate.types"
import { DateField } from "@/components/recruiting/date-field/DateField"
import { InterviewScheduleSelector } from "@/components/recruiting/interview-schedule/InterviewScheduleSelector"

const TEXT_PLACEHOLDER = "작성하세요"
const FILE_PLACEHOLDER =
  "파일을 첨부하세요. 파일은 10MB 이하의 PDF 파일만 업로드 할 수 있어요."
const PORTFOLIO_PLACEHOLDER =
  "링크를 입력하거나 파일을 첨부하세요. 파일은 10MB 이하의 PDF 파일만 업로드 할 수 있어요."
const UPLOAD_LABEL = "파일 첨부하기"

interface AnswerPreviewProps {
  question: TemplateQuestion
  interviewSlots: readonly string[]
}

export function AnswerPreview({
  question,
  interviewSlots,
}: AnswerPreviewProps) {
  const label = `${question.title} 답변 미리보기`

  switch (question.type) {
    case "SHORT_TEXT":
      return (
        <div inert>
          <TextFieldBox
            aria-label={label}
            placeholder={TEXT_PLACEHOLDER}
            readOnly
          />
        </div>
      )
    case "LONG_TEXT":
      return (
        <div inert>
          <TextArea
            aria-label={label}
            maxLength={question.maxLength}
            placeholder={TEXT_PLACEHOLDER}
          />
        </div>
      )
    case "RADIO":
    case "CHECKBOX":
    case "DROPDOWN":
      return (
        <ChoicePreview
          isMultiple={question.type === "CHECKBOX"}
          label={label}
          options={question.options.map(({ optionId, content }) => ({
            value: optionId,
            label: content,
          }))}
        />
      )
    case "DATE":
      return (
        <div inert>
          <DateField
            aria-label={label}
            onValueChange={() => undefined}
            value=""
          />
        </div>
      )
    case "SCHEDULE":
      return (
        <div inert>
          <InterviewScheduleSelector slots={interviewSlots} value={[]} />
        </div>
      )
    case "FILE":
    case "PORTFOLIO":
      return (
        <div inert>
          <FormAttachmentField
            aria-label={label}
            placeholder={
              question.type === "FILE"
                ? FILE_PLACEHOLDER
                : PORTFOLIO_PLACEHOLDER
            }
            readOnly={false}
            uploadLabel={UPLOAD_LABEL}
          />
        </div>
      )
  }
}

interface ChoicePreviewProps {
  isMultiple: boolean
  label: string
  options: Array<{ value: string; label: string }>
}

function ChoicePreview({ isMultiple, label, options }: ChoicePreviewProps) {
  return (
    <>
      <ul aria-label={label} className="sr-only">
        {options.map((option) => (
          <li key={option.value}>{option.label}</li>
        ))}
      </ul>
      <div inert>
        {isMultiple ? (
          <FormChoiceList
            aria-label={label}
            options={options}
            type="multiple"
            value={[]}
          />
        ) : (
          <FormChoiceList
            aria-label={label}
            options={options}
            type="single"
            value={null}
          />
        )}
      </div>
    </>
  )
}
