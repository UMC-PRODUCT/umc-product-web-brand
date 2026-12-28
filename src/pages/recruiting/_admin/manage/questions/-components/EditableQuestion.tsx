import { FormChoiceListEditor } from "@umc-product/react"

import { type TemplateQuestion } from "@/api/questionTemplate.types"
import { cn } from "@/utils/cn"

import { AnswerPreview } from "./AnswerPreview"
import { createOption } from "./questionForm"

interface EditableQuestionProps {
  question: TemplateQuestion
  number: string
  label: string
  isActive: boolean
  interviewSlots: readonly string[]
  onChange: (question: TemplateQuestion) => void
}

export function EditableQuestion({
  question,
  number,
  label,
  isActive,
  interviewSlots,
  onChange,
}: EditableQuestionProps) {
  const descriptionLineCount = question.description.split("\n").length

  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-12) px-(--umc-spacing-padding-6)">
      <div className="flex items-start gap-(--umc-spacing-gap-4) px-(--umc-spacing-padding-6)">
        <span className="w-7 shrink-0 font-semibold text-[18px] text-brand-default-600 leading-[1.4]">
          {number}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-(--umc-spacing-gap-4)">
          <div className="flex items-center gap-[2px]">
            <input
              aria-label={`${label} 제목`}
              className={cn(
                "field-sizing-content min-w-0 max-w-full rounded-(--umc-radius-6) bg-transparent font-semibold text-[18px] leading-[1.4] outline-offset-2 placeholder:text-placeholder focus-visible:outline-(--umc-color-border-primary-strong-500) focus-visible:outline-2",
                isActive ? "text-neutral-default-900" : "text-neutral-weak-500",
              )}
              onChange={(event) =>
                onChange({ ...question, title: event.target.value })
              }
              placeholder="질문을 작성하세요"
              required
              type="text"
              value={question.title}
            />
            {question.required && (
              <span
                aria-hidden
                className="font-semibold text-[18px] text-error leading-[1.4]"
              >
                *
              </span>
            )}
          </div>
          <textarea
            aria-label={`${label} 설명`}
            className={cn(
              "field-sizing-content w-full resize-none rounded-(--umc-radius-6) bg-transparent text-body-2-regular text-neutral-medium-600 outline-offset-2 placeholder:text-placeholder focus-visible:outline-(--umc-color-border-primary-strong-500) focus-visible:outline-2",
              !isActive && question.description === "" && "hidden",
            )}
            onChange={(event) =>
              onChange({ ...question, description: event.target.value })
            }
            placeholder="설명을 적어주세요 (선택 사항)"
            rows={descriptionLineCount}
            value={question.description}
          />
        </div>
      </div>
      <div className="flex min-w-0 flex-col pl-(--umc-spacing-padding-20)">
        <EditableAnswer
          interviewSlots={interviewSlots}
          label={label}
          onChange={onChange}
          question={question}
        />
      </div>
    </div>
  )
}

type EditableAnswerProps = Pick<
  EditableQuestionProps,
  "question" | "label" | "interviewSlots" | "onChange"
>

function EditableAnswer({
  question,
  label,
  interviewSlots,
  onChange,
}: EditableAnswerProps) {
  const { type, options, hasTrackOptions } = question
  const hasEditableOptions =
    (type === "RADIO" || type === "CHECKBOX") && !hasTrackOptions

  if (!hasEditableOptions) {
    return <AnswerPreview interviewSlots={interviewSlots} question={question} />
  }

  const removeOption = (optionId: string) =>
    onChange({
      ...question,
      options: options.filter((option) => option.optionId !== optionId),
    })

  return (
    <FormChoiceListEditor
      onOptionAdd={() =>
        onChange({ ...question, options: [...options, createOption()] })
      }
      onOptionChange={(optionId, content) =>
        onChange({
          ...question,
          options: options.map((option) =>
            option.optionId === optionId ? { ...option, content } : option,
          ),
        })
      }
      onOptionRemove={options.length > 1 ? removeOption : undefined}
      optionLabel={`${label} 보기`}
      options={options.map(({ optionId, content }) => ({
        id: optionId,
        label: content,
      }))}
      type={type === "RADIO" ? "single" : "multiple"}
    />
  )
}
