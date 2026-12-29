import { AddIcon } from "@umc-product/icons"
import { FloatingActionButton, FormSection } from "@umc-product/react"
import { type ReactNode, useId } from "react"

import {
  type TemplateQuestion,
  type TemplateSection,
} from "@/api/questionTemplate.types"
import { SortableList } from "@/components/recruiting/SortableList"
import { TRACK_LABELS } from "@/pages/recruiting/_applicant/notices/-components/apply/trackLabels"

import { QuestionItem } from "./QuestionItem"
import { focusAddButton, getAddButtonId } from "./questionFocus"
import { formatQuestionNumber } from "./questionForm"
import { type ActiveQuestion } from "./useActiveQuestion"
import { type QuestionForm } from "./useQuestionForm"

interface QuestionSectionProps {
  section: TemplateSection
  form: QuestionForm
  activeQuestion: ActiveQuestion
  interviewSlots: readonly string[]
  onQuestionAdded: (questionId: string) => void
}

export function QuestionSection({
  section,
  form,
  activeQuestion,
  interviewSlots,
  onQuestionAdded,
}: QuestionSectionProps) {
  const { sectionId } = section
  const label =
    section.type === "COMMON" ? section.title : TRACK_LABELS[section.track]

  const removeQuestion = (questionId: string) => {
    form.removeQuestion(sectionId, questionId)
    focusAddButton(sectionId)
  }

  return (
    <SectionFrame section={section}>
      <SortableList
        items={section.questions.map((question) => ({
          id: question.questionId,
          question,
        }))}
        onReorder={(items) =>
          form.reorderQuestions(
            sectionId,
            items.map(({ question }): TemplateQuestion => question),
          )
        }
        renderItem={({ question }, index, dragHandle) => (
          <QuestionItem
            activeQuestion={activeQuestion}
            dragHandle={dragHandle}
            interviewSlots={interviewSlots}
            number={formatQuestionNumber(index)}
            onChange={(changed) => form.changeQuestion(sectionId, changed)}
            onDelete={() => removeQuestion(question.questionId)}
            question={question}
            role={form.role}
            section={section}
            sectionLabel={label}
          />
        )}
      />
      <div className="flex justify-center pt-(--umc-spacing-padding-12) pb-(--umc-spacing-padding-8)">
        <FloatingActionButton
          aria-label={`${label} 질문 추가`}
          icon={<AddIcon weight="fill" />}
          id={getAddButtonId(sectionId)}
          onClick={() => onQuestionAdded(form.addQuestion(sectionId))}
        />
      </div>
    </SectionFrame>
  )
}

interface SectionFrameProps {
  section: TemplateSection
  children: ReactNode
}

function SectionFrame({ section, children }: SectionFrameProps) {
  const headingId = useId()

  if (section.type === "COMMON") {
    return (
      <FormSection level={2} title={section.title}>
        {children}
      </FormSection>
    )
  }

  return (
    <section
      aria-labelledby={headingId}
      className="overflow-hidden rounded-(--umc-radius-12) border border-primary-medium-300 bg-fill-neutral-weaker-50"
    >
      <h2
        className="flex items-center gap-[5px] bg-fill-primary-weak-75 px-(--umc-spacing-padding-32) py-(--umc-spacing-padding-10) font-semibold text-[18px] text-brand-default-600 leading-[1.4]"
        id={headingId}
      >
        {TRACK_LABELS[section.track]}{" "}
        <span className="text-body-3-medium">파트별 질문</span>
      </h2>
      <div className="pb-(--umc-spacing-padding-12)">{children}</div>
    </section>
  )
}
