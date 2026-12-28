import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { WarningIcon } from "@umc-product/icons"
import { Button, StepNavigation, useToast } from "@umc-product/react"
import { useState } from "react"
import { flushSync } from "react-dom"

import { getServerErrorMessage } from "@/api/errors"
import {
  generationDetailQuery,
  selectGenerationDetailRoleId,
} from "@/api/generation.queries"
import { type GenerationDetail } from "@/api/generation.types"
import { myInfoQuery } from "@/api/member.queries"
import { questionTemplateQuery } from "@/api/questionTemplate.queries"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

import { BasicInfoStep } from "./-components/BasicInfoStep"
import { QuestionStep } from "./-components/QuestionStep"
import { focusEmptyField } from "./-components/questionFocus"
import {
  getQuestionEditorRole,
  type QuestionEditorRole,
} from "./-components/questionForm"
import { type RecruitingPeriod } from "./-components/recruitingSchedule"
import { StatusCard } from "./-components/StatusCard"
import { useQuestionForm } from "./-components/useQuestionForm"
import { useScheduleForm } from "./-components/useScheduleForm"

const BASIC_INFO_DESCRIPTION = "모집 공고를 작성하고 게시할 수 있어요."
const TEMPLATE_DESCRIPTION =
  "학교별 모집 공고 작성에 필요한 기본 틀을 만들고 관리해요."
const NO_CURRENT_GENERATION_MESSAGE = "현재 기수 정보를 찾지 못했어요."
const LOADING_MESSAGE = "공식 리크루팅 기간을 불러오고 있어요."
const LOAD_FAILED_MESSAGE = "공식 리크루팅 기간을 불러오지 못했어요."
const TEMPLATE_LOADING_MESSAGE = "모집 문항을 불러오고 있어요."
const TEMPLATE_LOAD_FAILED_MESSAGE = "모집 문항을 불러오지 못했어요."
const TEMPLATE_NOT_READY_MESSAGE = "모집 문항을 불러온 뒤에 넘어갈 수 있어요."
const INCOMPLETE_QUESTION_MESSAGE = "사용 중인 섹션의 항목을 모두 적어주세요."
const STEP_PENDING_MESSAGE = "이 단계는 다음 작업에서 준비할게요."

const STEPS = ["기본 정보", "모집 문항", "모집 공고"] as const
const BASIC_INFO_STEP = 1
const QUESTION_STEP = 2

export const Route = createFileRoute("/recruiting/_admin/manage/questions/")({
  component: RecruitmentQuestionsPage,
})

function RecruitmentQuestionsPage() {
  const { data: me } = useQuery(myInfoQuery())
  const currentGeneration = me?.currentGisuMemberInfo
  const [currentStep, setCurrentStep] = useState(BASIC_INFO_STEP)

  return (
    <div className="pt-(--umc-spacing-padding-48) pr-[60px] pb-[80px] pl-(--umc-spacing-padding-32)">
      <div className="flex max-w-[1132px] flex-col gap-(--umc-spacing-gap-32)">
        <RecruitingPageHeader
          description={
            currentStep === BASIC_INFO_STEP
              ? BASIC_INFO_DESCRIPTION
              : TEMPLATE_DESCRIPTION
          }
          title="모집 문항 설정"
        />
        {!me ? (
          <StatusCard message={LOADING_MESSAGE} role="status" />
        ) : currentGeneration ? (
          <QuestionSettingContent
            challengerRoleId={selectGenerationDetailRoleId(
              me,
              currentGeneration.gisuId,
            )}
            currentStep={currentStep}
            gisuId={currentGeneration.gisuId}
            key={currentGeneration.gisuId}
            onStepChange={setCurrentStep}
            role={getQuestionEditorRole(me, currentGeneration.gisuId)}
          />
        ) : (
          <StatusCard message={NO_CURRENT_GENERATION_MESSAGE} role="alert" />
        )}
      </div>
    </div>
  )
}

function toRecruitingPeriod(detail: GenerationDetail): RecruitingPeriod | null {
  const {
    recruitingStartDate,
    recruitingStartTime,
    recruitingEndDate,
    recruitingEndTime,
  } = detail
  if (!recruitingStartDate || !recruitingEndDate) return null
  return {
    startDate: recruitingStartDate,
    startTime: recruitingStartTime,
    endDate: recruitingEndDate,
    endTime: recruitingEndTime,
  }
}

interface StepProps {
  gisuId: string
  role: QuestionEditorRole
  currentStep: number
  onStepChange: (step: number) => void
}

interface QuestionSettingContentProps extends StepProps {
  challengerRoleId: string | null
}

function QuestionSettingContent({
  challengerRoleId,
  ...stepProps
}: QuestionSettingContentProps) {
  const detail = useQuery(
    generationDetailQuery(stepProps.gisuId, challengerRoleId),
  )

  if (detail.data) {
    return (
      <QuestionSteps {...stepProps} period={toRecruitingPeriod(detail.data)} />
    )
  }
  if (detail.isLoadingError) {
    return (
      <StatusCard
        action={
          <Button
            color="neutral"
            isLoading={detail.isRefetching}
            onClick={() => detail.refetch()}
            size="sm"
            variant="weak"
          >
            다시 시도
          </Button>
        }
        message={getServerErrorMessage(detail.error) ?? LOAD_FAILED_MESSAGE}
        role="alert"
      />
    )
  }
  return <StatusCard message={LOADING_MESSAGE} role="status" />
}

interface QuestionStepsProps extends StepProps {
  period: RecruitingPeriod | null
}

function QuestionSteps({
  gisuId,
  role,
  currentStep,
  onStepChange,
  period,
}: QuestionStepsProps) {
  const toast = useToast()
  const scheduleForm = useScheduleForm(period)
  const template = useQuery(questionTemplateQuery(gisuId))
  const questionForm = useQuestionForm(template.data, role)

  const showErrorToast = (message: string) =>
    toast.show({
      message,
      color: "error",
      icon: <WarningIcon weight="fill" />,
    })

  const completeBasicInfo = (): boolean => {
    const result = scheduleForm.complete()
    if (!result.ok && result.message) showErrorToast(result.message)
    return result.ok
  }

  const completeQuestions = (): boolean => {
    if (!template.data) {
      showErrorToast(TEMPLATE_NOT_READY_MESSAGE)
      onStepChange(QUESTION_STEP)
      return false
    }
    const incompleteQuestionId = questionForm.findIncompleteQuestionId()
    if (incompleteQuestionId === null) return true
    showErrorToast(INCOMPLETE_QUESTION_MESSAGE)
    flushSync(() => onStepChange(QUESTION_STEP))
    focusEmptyField(incompleteQuestionId)
    return false
  }

  const moveTo = (step: number) => {
    if (step === currentStep) return
    const isGoingBack = step < currentStep
    if (isGoingBack) {
      onStepChange(step)
      return
    }
    const needsBasicInfo = currentStep === BASIC_INFO_STEP
    const needsQuestions = step > QUESTION_STEP
    if (needsBasicInfo && !completeBasicInfo()) return
    if (needsQuestions && !completeQuestions()) return
    onStepChange(step)
  }

  const renderQuestionStep = () => {
    if (template.data) {
      return (
        <QuestionStep
          form={questionForm}
          interviewEndDate={scheduleForm.values.interviewEndDate}
          interviewStartDate={scheduleForm.values.interviewStartDate}
          isRegistered={template.data.registered}
          onNext={() => moveTo(QUESTION_STEP + 1)}
          onPrevious={() => onStepChange(BASIC_INFO_STEP)}
          updatedAt={template.data.updatedAt}
        />
      )
    }
    if (template.isLoadingError) {
      return (
        <StatusCard
          action={
            <Button
              color="neutral"
              isLoading={template.isRefetching}
              onClick={() => template.refetch()}
              size="sm"
              variant="weak"
            >
              다시 시도
            </Button>
          }
          message={
            getServerErrorMessage(template.error) ??
            TEMPLATE_LOAD_FAILED_MESSAGE
          }
          role="alert"
        />
      )
    }
    return <StatusCard message={TEMPLATE_LOADING_MESSAGE} role="status" />
  }

  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-32)">
      <StepNavigation
        aria-label="모집 문항 설정 단계"
        className="[&_.umc-step-navigation__step]:relative"
        currentStep={currentStep}
        steps={STEPS.map((label, index) => (
          <button
            className="before:absolute before:inset-0 before:rounded-(--umc-radius-12)"
            key={label}
            onClick={() => moveTo(index + 1)}
            type="button"
          >
            {label}
          </button>
        ))}
      />
      {currentStep === BASIC_INFO_STEP && (
        <BasicInfoStep
          form={scheduleForm}
          onNext={() => moveTo(QUESTION_STEP)}
          period={period}
        />
      )}
      {currentStep === QUESTION_STEP && renderQuestionStep()}
      {currentStep > QUESTION_STEP && (
        <StatusCard message={STEP_PENDING_MESSAGE} role="status" />
      )}
    </div>
  )
}
