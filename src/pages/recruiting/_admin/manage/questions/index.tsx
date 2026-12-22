import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { WarningIcon } from "@umc-product/icons"
import { Button, StepNavigation, useToast } from "@umc-product/react"
import { type ReactNode, useState } from "react"

import { getServerErrorMessage } from "@/api/errors"
import {
  generationDetailQuery,
  selectGenerationDetailRoleId,
} from "@/api/generation.queries"
import { type GenerationDetail } from "@/api/generation.types"
import { myInfoQuery } from "@/api/member.queries"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

import { BasicInfoStep } from "./-components/BasicInfoStep"
import { type RecruitingPeriod } from "./-components/recruitingSchedule"
import { useScheduleForm } from "./-components/useScheduleForm"

const PAGE_DESCRIPTION = "모집 공고를 작성하고 게시할 수 있어요."
const NO_CURRENT_GENERATION_MESSAGE = "현재 기수 정보를 찾지 못했어요."
const LOADING_MESSAGE = "공식 리크루팅 기간을 불러오고 있어요."
const LOAD_FAILED_MESSAGE = "공식 리크루팅 기간을 불러오지 못했어요."
const STEP_PENDING_MESSAGE = "이 단계는 다음 작업에서 준비할게요."

const STEPS = ["기본 정보", "모집 문항", "모집 공고"] as const
const BASIC_INFO_STEP = 1

export const Route = createFileRoute("/recruiting/_admin/manage/questions/")({
  component: RecruitmentQuestionsPage,
})

function RecruitmentQuestionsPage() {
  const { data: me } = useQuery(myInfoQuery())
  const currentGeneration = me?.currentGisuMemberInfo

  return (
    <div className="pt-(--umc-spacing-padding-48) pr-[60px] pb-[80px] pl-(--umc-spacing-padding-32)">
      <div className="flex max-w-[1132px] flex-col gap-(--umc-spacing-gap-32)">
        <RecruitingPageHeader
          description={PAGE_DESCRIPTION}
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
            gisuId={currentGeneration.gisuId}
            key={currentGeneration.gisuId}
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

interface QuestionSettingContentProps {
  gisuId: string
  challengerRoleId: string | null
}

function QuestionSettingContent({
  gisuId,
  challengerRoleId,
}: QuestionSettingContentProps) {
  const detail = useQuery(generationDetailQuery(gisuId, challengerRoleId))

  if (detail.data) {
    return <QuestionSteps period={toRecruitingPeriod(detail.data)} />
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

function QuestionSteps({ period }: { period: RecruitingPeriod | null }) {
  const toast = useToast()
  const [currentStep, setCurrentStep] = useState(BASIC_INFO_STEP)
  const scheduleForm = useScheduleForm(period)

  const moveTo = (step: number) => {
    if (step === currentStep) return
    if (currentStep === BASIC_INFO_STEP) {
      const result = scheduleForm.complete()
      if (!result.ok) {
        if (result.message) {
          toast.show({
            message: result.message,
            color: "error",
            icon: <WarningIcon weight="fill" />,
          })
        }
        return
      }
    }
    setCurrentStep(step)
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
      {currentStep === BASIC_INFO_STEP ? (
        <BasicInfoStep
          form={scheduleForm}
          onNext={() => moveTo(currentStep + 1)}
          period={period}
        />
      ) : (
        <StatusCard message={STEP_PENDING_MESSAGE} role="status" />
      )}
    </div>
  )
}

interface StatusCardProps {
  message: string
  role: "status" | "alert"
  action?: ReactNode
}

function StatusCard({ message, role, action }: StatusCardProps) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-(--umc-radius-14) border border-neutral-weaker-100 bg-white py-20">
      <p className="text-body-3-medium text-teal-grey-600" role={role}>
        {message}
      </p>
      {action}
    </div>
  )
}
