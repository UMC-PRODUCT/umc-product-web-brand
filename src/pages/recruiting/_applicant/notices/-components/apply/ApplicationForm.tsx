import { useMutation } from "@tanstack/react-query"
import { useBlocker, useNavigate } from "@tanstack/react-router"
import { WarningIcon, WarningTriangleIcon } from "@umc-product/icons"
import { Button, Dialog, useToast } from "@umc-product/react"
import { useEffect, useMemo, useReducer, useRef, useState } from "react"

import {
  submitApplicationPreview,
  uploadPortfolioFile,
} from "@/api/application.api"
import { type ApplyFormResponse } from "@/api/application.types"
import { type ChallengerTrack } from "@/api/applicationForm.types"
import { type NoticeDetail } from "@/api/notice.types"

import { ApplicationFormHeader } from "./ApplicationFormHeader"
import { ApplicationFormSheet } from "./ApplicationFormSheet"
import { ApplicationQuestionField } from "./ApplicationQuestionField"
import {
  buildSubmitRequest,
  findMissingRequiredQuestions,
  isQuestionAnswered,
  type MissingRequiredQuestion,
} from "./applicationAnswers"
import {
  buildApplicationSteps,
  FIRST_CHOICE_QUESTION_ID,
} from "./applicationSteps"
import {
  applyFormReducer,
  hasWrittenContent,
  INITIAL_APPLY_FORM_STATE,
} from "./applyFormReducer"
import { PartChoiceField } from "./PartChoiceField"
import { focusQuestion } from "./questionFocus"
import { SubmitConfirmDialog } from "./SubmitConfirmDialog"
import { getTrackLabel } from "./trackLabels"

export const EMPTY_FORM_MESSAGE = "지원서 양식이 아직 없어요."
// Figma 2188:315102 필수 문항 미응답 토스트
export const MISSING_REQUIRED_TOAST_MESSAGE = "응답하지 않은 필수 문항이 있어요"
export const MISSING_REQUIRED_TOAST_ACTION = "확인하기"
// 시안에 없는 문구라 디자이너 확인이 필요하다
export const SUBMIT_FAILED_TOAST_MESSAGE =
  "지원서를 제출하지 못했어요. 다시 시도해 주세요."

// Figma 2188:311957 페이지 이탈 모달
export const LEAVE_DIALOG_TITLE = "페이지를 나가시겠어요?"
export const LEAVE_DIALOG_DESCRIPTION =
  "페이지를 나가면 작성중인 내용은 삭제되며, 복구할 수 없어요."
export const LEAVE_DIALOG_LEAVE_LABEL = "나가기"
export const LEAVE_DIALOG_STAY_LABEL = "계속 작성하기"

interface ApplicationFormProps {
  notice: NoticeDetail
  form: ApplyFormResponse
  // 제출이 끝나면 부른다. 완료 화면으로 보내는 일은 부르는 쪽이 한다
  onSubmitted: (firstChoice: ChallengerTrack) => void
}

// 지원서 작성 폼. 양식을 단계로 나눠 한 단계씩 보여 주고 이전·다음으로 오간다
export function ApplicationForm({
  notice,
  form,
  onSubmitted,
}: ApplicationFormProps) {
  const navigate = useNavigate()
  const toast = useToast()
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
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

  // 토스트의 "확인하기"는 토스트가 뜬 시점의 화면을 기억하므로 최신 단계를 ref로 읽는다
  const stepIndexRef = useRef(state.stepIndex)
  stepIndexRef.current = state.stepIndex

  // 문항별로 마지막에 시작한 업로드. 업로드 중에 단계를 옮겨도 결과는 답에 담기지만,
  // 그사이 답을 고쳤거나 다른 파일을 올렸으면 늦게 끝난 업로드가 새 답을 덮어쓰지 않게 버린다
  const activeUploadsRef = useRef(new Map<string, symbol>())
  const uploadFile = async (questionId: string, file: File) => {
    const token = Symbol(questionId)
    activeUploadsRef.current.set(questionId, token)
    const isCurrent = () => activeUploadsRef.current.get(questionId) === token
    try {
      const uploaded = await uploadPortfolioFile(file)
      return isCurrent() ? uploaded : null
    } catch (error) {
      if (!isCurrent()) return null
      throw error
    }
  }

  const goToStep = (stepIndex: number) =>
    dispatch({ type: "go-to-step", stepIndex })

  const moveToQuestion = ({
    stepIndex,
    questionId,
  }: MissingRequiredQuestion) => {
    if (stepIndex === stepIndexRef.current) {
      focusQuestion(questionId)
      return
    }
    pendingFocusRef.current = questionId
    goToStep(stepIndex)
  }

  // Figma 2188:315102, 2188:316118: 토스트에서 확인하기를 누르면 첫 빈 문항으로 이동한다
  const showMissingRequired = (missing: MissingRequiredQuestion[]) => {
    const [first] = missing
    if (!first) return
    dispatch({
      type: "flag-questions",
      questionIds: missing.map((item) => item.questionId),
    })
    toast.show({
      message: MISSING_REQUIRED_TOAST_MESSAGE,
      color: "error",
      icon: <WarningIcon weight="fill" />,
      action: {
        label: MISSING_REQUIRED_TOAST_ACTION,
        onClick: () => moveToQuestion(first),
      },
    })
  }

  // 작성한 내용이 있을 때만 페이지를 나가기 전에 확인한다. 제출이 끝나면 막지 않는다
  const shouldBlockRef = useRef(false)
  shouldBlockRef.current = hasWrittenContent(state)
  const isSubmittedRef = useRef(false)
  const isLeavingRef = useRef(false)
  const blocker = useBlocker({
    shouldBlockFn: () => shouldBlockRef.current && !isSubmittedRef.current,
    enableBeforeUnload: () => shouldBlockRef.current && !isSubmittedRef.current,
    withResolver: true,
  })

  const submitMutation = useMutation({
    // 실제로 제출하지 않는다. submitApplication으로 바꾸기 전에는 운영에 배포하지 않는다
    mutationFn: submitApplicationPreview,
    onSuccess: (_response, request) => {
      isSubmittedRef.current = true
      onSubmitted(request.firstChoice)
    },
    onError: () => {
      toast.show({
        message: SUBMIT_FAILED_TOAST_MESSAGE,
        color: "error",
        icon: <WarningIcon weight="fill" />,
      })
    },
  })

  const handlePrevious = () => {
    if (state.stepIndex === 0) {
      void navigate({ to: "/recruiting/notices/open" })
      return
    }
    goToStep(state.stepIndex - 1)
  }

  const handleNext = () => {
    const nextIndex = state.stepIndex + 1
    // 희망 파트를 고르지 않고 파트 단계로 들어가면 보여 줄 문항이 없어 필수 문항 확인과 같은 안내를 한다
    if (
      plan.steps[nextIndex]?.kind === "track" &&
      state.firstChoice === null &&
      plan.partChoiceStepIndex !== null &&
      plan.partChoiceStepIndex !== nextIndex
    ) {
      showMissingRequired(
        findMissingRequiredQuestions(plan, state.answers, null).filter(
          (item) => item.questionId === FIRST_CHOICE_QUESTION_ID,
        ),
      )
      return
    }
    goToStep(nextIndex)
  }

  const handleSubmit = () => {
    if (submitMutation.isPending) return
    const missing = findMissingRequiredQuestions(
      plan,
      state.answers,
      state.firstChoice,
    )
    if (missing.length > 0) {
      showMissingRequired(missing)
      return
    }
    if (state.firstChoice === null) return
    setIsConfirmOpen(true)
  }

  const handleConfirmSubmit = () => {
    if (state.firstChoice === null) return
    submitMutation.mutate(
      buildSubmitRequest(
        notice.noticeId,
        state.firstChoice,
        form.sections,
        state.answers,
      ),
    )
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
      <ApplicationFormSheet
        header={
          <ApplicationFormHeader
            partLabel={
              step.kind === "track" && state.firstChoice
                ? getTrackLabel(state.firstChoice)
                : undefined
            }
            schoolLogoUrl={notice.schoolLogoImageUrl ?? undefined}
            schoolName={notice.schoolName ?? undefined}
            title={notice.title}
          />
        }
      >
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
              onAnswerChange={(answer) => {
                activeUploadsRef.current.delete(item.question.questionId)
                dispatch({
                  type: "set-answer",
                  questionId: item.question.questionId,
                  answer,
                })
              }}
              onUploadFile={(file) =>
                uploadFile(item.question.questionId, file)
              }
              question={item.question}
            />
          ),
        )}
      </ApplicationFormSheet>

      <div className="flex items-center justify-between px-(--umc-spacing-padding-12)">
        <Button
          color="neutral"
          onClick={handlePrevious}
          size="md"
          variant="weak"
        >
          이전
        </Button>
        <Button
          color="brand"
          isLoading={submitMutation.isPending}
          onClick={isLastStep ? handleSubmit : handleNext}
          size="md"
          variant="fill"
        >
          {isLastStep ? "제출하기" : `다음 ${state.stepIndex + 1}/${stepCount}`}
        </Button>
      </div>

      {/* 인스턴스 값(Figma 2188:313895): 계속 작성하기 버튼 바탕이 디자인 시스템 기본(Error/Medium-100)과 달리 Error/Weak-75(red-75)다 */}
      <Dialog
        cancelLabel={LEAVE_DIALOG_LEAVE_LABEL}
        className="[&_.umc-button[data-color=red]]:[--umc-button-bg:var(--umc-color-red-75)]"
        color="error"
        confirmLabel={LEAVE_DIALOG_STAY_LABEL}
        description={LEAVE_DIALOG_DESCRIPTION}
        icon={<WarningTriangleIcon weight="fill" />}
        onCancel={() => {
          isLeavingRef.current = true
          blocker.proceed?.()
        }}
        onOpenChange={(open) => {
          // 계속 작성하기와 바깥 클릭, Esc는 모두 이동을 취소한다. 나가기는 onCancel에서 이미 처리했다
          if (!open && !isLeavingRef.current) blocker.reset?.()
          if (open) isLeavingRef.current = false
        }}
        open={blocker.status === "blocked"}
        title={LEAVE_DIALOG_TITLE}
      />

      <SubmitConfirmDialog
        firstChoice={state.firstChoice}
        notice={notice}
        onConfirm={handleConfirmSubmit}
        onOpenChange={setIsConfirmOpen}
        open={isConfirmOpen}
      />
    </div>
  )
}
