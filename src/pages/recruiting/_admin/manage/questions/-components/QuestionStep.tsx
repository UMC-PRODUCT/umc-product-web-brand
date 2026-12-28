import { Button } from "@umc-product/react"
import { useEffect, useMemo, useState } from "react"

import { createInterviewSlots } from "./interviewSlots"
import { QuestionSection } from "./QuestionSection"
import { focusEmptyField } from "./questionFocus"
import { useActiveQuestion } from "./useActiveQuestion"
import { type QuestionForm } from "./useQuestionForm"

interface QuestionStepProps {
  form: QuestionForm
  isRegistered: boolean
  updatedAt: string | null
  interviewStartDate: string
  interviewEndDate: string
  onPrevious: () => void
  onNext: () => void
}

function formatUpdatedAt(updatedAt: string): string {
  const fullText = new Date(updatedAt).toLocaleString("sv-SE", {
    timeZone: "Asia/Seoul",
    dateStyle: "short",
    timeStyle: "short",
  })
  return fullText.slice(2)
}

export function QuestionStep({
  form,
  isRegistered,
  updatedAt,
  interviewStartDate,
  interviewEndDate,
  onPrevious,
  onNext,
}: QuestionStepProps) {
  const isWaitingForCentral = form.role === "SCHOOL" && !isRegistered

  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-32)">
      {isWaitingForCentral ? (
        <WaitingForCentral />
      ) : (
        <QuestionSections
          form={form}
          interviewEndDate={interviewEndDate}
          interviewStartDate={interviewStartDate}
          updatedAt={updatedAt}
        />
      )}
      <div className="flex justify-between px-4">
        <Button color="neutral" onClick={onPrevious} size="md" variant="weak">
          이전
        </Button>
        <Button onClick={onNext} size="md">
          다음
        </Button>
      </div>
    </div>
  )
}

function WaitingForCentral() {
  return (
    <p
      className="py-[180px] text-center text-body-3-regular text-neutral-weak-500"
      role="status"
    >
      모집 문항을 작성할 수 없어요.
      <br />
      중앙에서 공통 문항을 등록한 후 작성할 수 있어요.
    </p>
  )
}

type QuestionSectionsProps = Pick<
  QuestionStepProps,
  "form" | "updatedAt" | "interviewStartDate" | "interviewEndDate"
>

function QuestionSections({
  form,
  updatedAt,
  interviewStartDate,
  interviewEndDate,
}: QuestionSectionsProps) {
  const activeQuestion = useActiveQuestion()
  const [addedQuestionId, setAddedQuestionId] = useState<string | null>(null)
  const interviewSlots = useMemo(
    () => createInterviewSlots(interviewStartDate, interviewEndDate),
    [interviewStartDate, interviewEndDate],
  )

  useEffect(() => {
    if (addedQuestionId) focusEmptyField(addedQuestionId)
  }, [addedQuestionId])

  return (
    <div className="relative flex flex-col gap-(--umc-spacing-gap-32)">
      {updatedAt && (
        <p className="absolute top-0 right-2 text-body-3-regular text-neutral-weak-500">
          최근 수정{" "}
          <time dateTime={updatedAt}>{formatUpdatedAt(updatedAt)}</time>
        </p>
      )}
      {form.sections.map((section) => (
        <QuestionSection
          activeQuestion={activeQuestion}
          form={form}
          interviewSlots={interviewSlots}
          key={section.sectionId}
          onQuestionAdded={setAddedQuestionId}
          section={section}
        />
      ))}
    </div>
  )
}
