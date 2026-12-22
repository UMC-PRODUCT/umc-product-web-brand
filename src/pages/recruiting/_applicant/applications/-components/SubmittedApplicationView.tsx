import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { Button } from "@umc-product/react"
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react"

import { type ChallengerTrack } from "@/api/applicationForm.types"
import { MyApplicationNotFoundError } from "@/api/myApplication.api"
import {
  myApplicationQuery,
  submittedAnswersQuery,
} from "@/api/myApplication.queries"
import { getRecruitedTracks } from "@/api/noticePart"

import { ApplicationFormHeader } from "../../notices/-components/apply/ApplicationFormHeader"
import { ApplicationFormSheet } from "../../notices/-components/apply/ApplicationFormSheet"
import { ApplicationQuestionField } from "../../notices/-components/apply/ApplicationQuestionField"
import { PartChoiceField } from "../../notices/-components/apply/PartChoiceField"
import { getTrackLabel } from "../../notices/-components/apply/trackLabels"
import {
  NoticeLoadError,
  NoticeLoading,
} from "../../notices/-components/NoticePage"
import { APPLICATION_MESSAGES } from "./applicationMessages"
import { SubmittedCaption } from "./SubmittedCaption"
import {
  convertSubmittedAnswers,
  type SubmittedApplicationData,
} from "./submittedAnswers"

interface SubmittedApplicationViewProps {
  applicationId: string
}

// 제출한 지원서(Figma 2210:341131~2210:342636). 지원하기와 같은 문항 컴포넌트를 읽기 전용으로 그린다.
// 필수 검사, 제출, 이탈 확인은 없다
export function SubmittedApplicationView({
  applicationId,
}: SubmittedApplicationViewProps) {
  const navigate = useNavigate()
  const { data, error } = useQuery(submittedAnswersQuery(applicationId))
  // 희망 파트에 보여 줄 공고의 모집 파트. 상세 조회가 끝나지 않았거나 실패하면 지원한 파트만 보여 주고,
  // 이 조회가 실패해도 화면 전체를 오류로 만들지 않는다
  const { data: application } = useQuery(myApplicationQuery(applicationId))
  const converted = useMemo(
    () => (data ? convertSubmittedAnswers(data) : null),
    [data],
  )

  const goToDetail = () =>
    void navigate({
      to: "/recruiting/applications/$applicationId",
      params: { applicationId },
    })

  if (!data || !converted) {
    const isNotFound = error instanceof MyApplicationNotFoundError
    return (
      <div className="flex flex-col gap-(--umc-spacing-gap-16)">
        {error ? (
          <NoticeLoadError>
            {isNotFound
              ? APPLICATION_MESSAGES.notFound
              : APPLICATION_MESSAGES.answersLoadError}
          </NoticeLoadError>
        ) : (
          <NoticeLoading>{APPLICATION_MESSAGES.answersLoading}</NoticeLoading>
        )}
        <ButtonRow>
          <Button
            color="neutral"
            // 없는 지원서면 지원한 공고 상세도 없으므로 목록으로 보낸다
            onClick={
              isNotFound
                ? () => void navigate({ to: "/recruiting/applications" })
                : goToDetail
            }
            size="md"
            variant="weak"
          >
            이전
          </Button>
        </ButtonRow>
      </div>
    )
  }

  return (
    // 다른 지원서로 바뀌면 1단계부터 다시 시작한다
    <SubmittedApplicationSteps
      appliedTrack={data.appliedTrack}
      converted={converted}
      parts={getRecruitedTracks(
        application?.notice.parts ?? [],
        data.appliedTrack,
      )}
      key={applicationId}
      onClose={goToDetail}
      caption={
        (data.submittedAt || application) && (
          <SubmittedCaption
            result={application?.result}
            submittedAt={data.submittedAt}
          />
        )
      }
      schoolLogoImageUrl={data.schoolLogoImageUrl}
      schoolName={data.schoolName}
      title={data.noticeTitle}
    />
  )
}

interface SubmittedApplicationStepsProps {
  converted: SubmittedApplicationData
  appliedTrack: ChallengerTrack
  // 희망 파트 선택지. 공고가 모집한 파트 전체이고 지원한 파트를 반드시 포함한다
  parts: ChallengerTrack[]
  title: string
  schoolName: string | null
  schoolLogoImageUrl: string | null
  // 머리글 오른쪽의 제출 시각과 결과
  caption: ReactNode
  // 첫 단계의 이전과 마지막 단계의 닫기
  onClose: () => void
}

function SubmittedApplicationSteps({
  converted,
  appliedTrack,
  parts,
  title,
  schoolName,
  schoolLogoImageUrl,
  caption,
  onClose,
}: SubmittedApplicationStepsProps) {
  const { steps, answers, interviewSlots } = converted
  const [stepIndex, setStepIndex] = useState(0)
  const stepCount = steps.length
  const step = steps[stepIndex]
  const isLastStep = stepIndex >= stepCount - 1

  // 단계를 옮기면 맨 위로 올린다. 처음 그릴 때는 올리지 않는다
  const isFirstRenderRef = useRef(true)
  // biome-ignore lint/correctness/useExhaustiveDependencies: 단계가 바뀔 때만 실행한다
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false
      return
    }
    window.scrollTo({ top: 0 })
  }, [stepIndex])

  if (!step) {
    return (
      <div className="flex flex-col gap-(--umc-spacing-gap-16)">
        <NoticeLoadError>{APPLICATION_MESSAGES.answersEmpty}</NoticeLoadError>
        <ButtonRow>
          <Button color="neutral" onClick={onClose} size="md" variant="weak">
            이전
          </Button>
        </ButtonRow>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-16)">
      <ApplicationFormSheet
        header={
          <ApplicationFormHeader
            caption={caption}
            partLabel={step.track ? getTrackLabel(step.track) : undefined}
            schoolLogoUrl={schoolLogoImageUrl ?? undefined}
            schoolName={schoolName ?? undefined}
            title={title}
          />
        }
      >
        {step.items.map((item) =>
          item.kind === "part-choice" ? (
            <PartChoiceField
              key="part-choice"
              number={item.number}
              // 서버 응답에는 지원한 파트만 있어 공고의 모집 파트를 모두 보여 주고 지원한 파트에 체크한다
              parts={parts}
              readOnly
              value={appliedTrack}
            />
          ) : (
            <ApplicationQuestionField
              answer={answers[item.question.questionId]}
              interviewSlots={interviewSlots}
              key={item.question.questionId}
              number={item.number}
              question={item.question}
              readOnly
            />
          ),
        )}
      </ApplicationFormSheet>

      <ButtonRow>
        <Button
          color="neutral"
          onClick={() =>
            stepIndex === 0 ? onClose() : setStepIndex(stepIndex - 1)
          }
          size="md"
          variant="weak"
        >
          이전
        </Button>
        <Button
          color="brand"
          onClick={() => (isLastStep ? onClose() : setStepIndex(stepIndex + 1))}
          size="md"
          variant="fill"
        >
          {isLastStep ? "닫기" : `다음 ${stepIndex + 1}/${stepCount}`}
        </Button>
      </ButtonRow>
    </div>
  )
}

// 지원하기와 같은 버튼 줄(좌우 여백 12)
function ButtonRow({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center justify-between px-(--umc-spacing-padding-12)">
      {children}
    </div>
  )
}
