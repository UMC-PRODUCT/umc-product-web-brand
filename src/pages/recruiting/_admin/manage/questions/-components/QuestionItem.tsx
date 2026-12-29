import {
  CheckboxIcon,
  CloudUploadIcon,
  RadioIcon,
  TextLineIcon,
} from "@umc-product/icons"
import {
  FormQuestion,
  FormQuestionEditor,
  FormQuestionTypeList,
} from "@umc-product/react"
import { type ReactNode } from "react"

import {
  type TemplateQuestion,
  type TemplateSection,
} from "@/api/questionTemplate.types"
import { type DragHandleProps } from "@/components/recruiting/SortableList"

import { AnswerPreview } from "./AnswerPreview"
import { EditableQuestion } from "./EditableQuestion"
import { getQuestionElementId } from "./questionFocus"
import {
  canChangeQuestionType,
  canDeleteQuestion,
  canEditQuestion,
  canReorderQuestion,
  changeQuestionType,
  isSelectableQuestionType,
  type QuestionEditorRole,
  type SelectableQuestionType,
} from "./questionForm"
import { type ActiveQuestion } from "./useActiveQuestion"

const QUESTION_TYPE_ITEMS: Array<{
  value: SelectableQuestionType
  label: string
  icon: ReactNode
}> = [
  {
    value: "SHORT_TEXT",
    label: "주관식",
    icon: <TextLineIcon weight="fill" />,
  },
  { value: "LONG_TEXT", label: "장문형", icon: <TextLineIcon weight="fill" /> },
  { value: "RADIO", label: "단일선택", icon: <RadioIcon /> },
  { value: "CHECKBOX", label: "복수 선택", icon: <CheckboxIcon /> },
  { value: "FILE", label: "파일업로드", icon: <CloudUploadIcon /> },
]

interface QuestionItemProps {
  question: TemplateQuestion
  section: TemplateSection
  sectionLabel: string
  number: string
  role: QuestionEditorRole
  activeQuestion: ActiveQuestion
  dragHandle: DragHandleProps
  interviewSlots: readonly string[]
  onChange: (question: TemplateQuestion) => void
  onDelete: () => void
}

export function QuestionItem({
  question,
  section,
  sectionLabel,
  number,
  role,
  activeQuestion,
  dragHandle,
  interviewSlots,
  onChange,
  onDelete,
}: QuestionItemProps) {
  const elementId = getQuestionElementId(question.questionId)

  if (!canEditQuestion(question, role)) {
    return (
      <div
        className="pt-(--umc-spacing-padding-32) pr-(--umc-spacing-padding-24) pb-[38px] pl-(--umc-spacing-padding-20)"
        id={elementId}
      >
        <FormQuestion
          description={
            question.description ? (
              <span className="whitespace-pre-line">
                {question.description}
              </span>
            ) : undefined
          }
          number={number}
          required={question.required}
          title={
            <span className="text-neutral-weak-500">{question.title}</span>
          }
        >
          <AnswerPreview interviewSlots={interviewSlots} question={question} />
        </FormQuestion>
      </div>
    )
  }

  const label = `${sectionLabel} ${number}번 질문`
  const isActive = activeQuestion.activeId === question.questionId

  return (
    <FormQuestionEditor
      {...activeQuestion.getActivationProps(question.questionId)}
      active={isActive}
      deleteLabel={`${label} 삭제`}
      dragHandleProps={
        canReorderQuestion(question, role)
          ? { ...dragHandle, "aria-label": `${label} 순서 바꾸기` }
          : undefined
      }
      id={elementId}
      onDelete={
        canDeleteQuestion(question, section, role) ? onDelete : undefined
      }
      onRequiredChange={(required) => onChange({ ...question, required })}
      required={question.required}
      toolbar={
        canChangeQuestionType(question) ? (
          <FormQuestionTypeList
            items={QUESTION_TYPE_ITEMS}
            onValueChange={(type) => {
              if (isSelectableQuestionType(type)) {
                onChange(changeQuestionType(question, type))
              }
            }}
            value={question.type}
          />
        ) : undefined
      }
    >
      <EditableQuestion
        interviewSlots={interviewSlots}
        isActive={isActive}
        label={label}
        number={number}
        onChange={onChange}
        question={question}
      />
    </FormQuestionEditor>
  )
}
