import { useNavigate } from "@tanstack/react-router"
import { Button, FormSheet } from "@umc-product/react"
import { useEffect, useMemo, useReducer, useRef } from "react"

import { uploadPortfolioFile } from "@/api/application.api"
import { type RecruitingApplicationFormV2Response } from "@/api/applicationForm.types"
import { type NoticeDetail } from "@/api/notice.types"

import { ApplicationFormHeader } from "./ApplicationFormHeader"
import { ApplicationQuestionField } from "./ApplicationQuestionField"
import { isQuestionAnswered } from "./applicationAnswers"
import {
  buildApplicationSteps,
  FIRST_CHOICE_QUESTION_ID,
} from "./applicationSteps"
import { applyFormReducer, INITIAL_APPLY_FORM_STATE } from "./applyFormReducer"
import { PartChoiceField } from "./PartChoiceField"
import { focusQuestion } from "./questionFocus"
import { getTrackLabel } from "./trackLabels"

export const EMPTY_FORM_MESSAGE = "지원서 양식이 아직 없어요."

interface ApplicationFormProps {
  notice: NoticeDetail
  form: RecruitingApplicationFormV2Response
}

// 지원서 작성 폼. 양식을 단계로 나눠 한 단계씩 보여 주고 이전·다음으로 오간다
export function ApplicationForm({ notice, form }: ApplicationFormProps) {
  const navigate = useNavigate()
  const [state, dispatch] = useReducer(
    applyFormReducer,
    INITIAL_APPLY_FORM_STATE,
  )
  const plan = useMemo(
    () => buildApplicationSteps(form.sections, state.firstChoice),
    [form.sections, state.firstChoice],
  )
  const stepCount = plan.steps.length
  const step = plan.steps[state.stepIndex]
  const isLastStep = state.stepIndex >= stepCount - 1

  // 단계를 옮기면 맨 위로 올린다. 미응답 문항으로 이동할 때는 그 문항으로 간다
  const pendingFocusRef = useRef<string | null>(null)
  const isFirstRenderRef = useRef(true)
  // biome-ignore lint/correctness/useExhaustiveDependencies: 단계가 바뀔 때만 실행한다
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false
      return
    }
    const pending = pendingFocusRef.current
    pendingFocusRef.current = null
    if (pending && focusQuestion(pending)) return
    window.scrollTo({ top: 0 })
  }, [state.stepIndex])

  const goToStep = (stepIndex: number) =>
    dispatch({ type: "go-to-step", stepIndex })

  const handlePrevious = () => {
    if (state.stepIndex === 0) {
      void navigate({ to: "/recruiting/notices/open" })
      return
    }
    goToStep(state.stepIndex - 1)
  }

  const handleNext = () => {
    if (isLastStep) return
    goToStep(state.stepIndex + 1)
  }

  if (!step) {
    return (
      <p
        className="py-16 text-center text-body-1-medium text-neutral-weak-500"
        role="status"
      >
        {EMPTY_FORM_MESSAGE}
      </p>
    )
  }

  const flagged = new Set(state.flaggedQuestionIds)

  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-16)">
      <FormSheet
        header={
          <ApplicationFormHeader
            partLabel={
              step.kind === "track" && state.firstChoice
                ? getTrackLabel(state.firstChoice)
                : undefined
            }
            schoolLogoUrl={notice.schoolLogoImageUrl ?? undefined}
            title={notice.title}
          />
        }
      >
        {/* Figma 2188:295688 Form/Question Editor 높이 157 = 문항 87 + 위 여백 32 + 아래 여백 38.
            시트 본문(위 8, 아래 32)과 합쳐 문항 사이 간격 70, 첫 문항 위 32, 마지막 문항 아래 70이 되게 맞춘다 */}
        <div className="flex flex-col gap-[70px] pt-(--umc-spacing-padding-24) pb-[38px]">
          {step.items.map((item) =>
            item.kind === "part-choice" ? (
              <PartChoiceField
                invalid={
                  flagged.has(FIRST_CHOICE_QUESTION_ID) &&
                  state.firstChoice === null
                }
                key="part-choice"
                number={item.number}
                onValueChange={(firstChoice) =>
                  dispatch({ type: "set-first-choice", firstChoice })
                }
                parts={plan.parts}
                value={state.firstChoice}
              />
            ) : (
              <ApplicationQuestionField
                answer={state.answers[item.question.questionId]}
                interviewSlots={form.interviewSlots}
                invalid={
                  flagged.has(item.question.questionId) &&
                  !isQuestionAnswered(
                    item.question,
                    state.answers[item.question.questionId],
                  )
                }
                key={item.question.questionId}
                number={item.number}
                onAnswerChange={(answer) =>
                  dispatch({
                    type: "set-answer",
                    questionId: item.question.questionId,
                    answer,
                  })
                }
                onUploadFile={uploadPortfolioFile}
                question={item.question}
              />
            ),
          )}
        </div>
      </FormSheet>

      <div className="flex items-center justify-between px-(--umc-spacing-padding-12)">
        <Button
          color="neutral"
          onClick={handlePrevious}
          size="md"
          variant="weak"
        >
          이전
        </Button>
        <Button color="brand" onClick={handleNext} size="md" variant="fill">
          {isLastStep ? "제출하기" : `다음 ${state.stepIndex + 1}/${stepCount}`}
        </Button>
      </div>
    </div>
  )
}
