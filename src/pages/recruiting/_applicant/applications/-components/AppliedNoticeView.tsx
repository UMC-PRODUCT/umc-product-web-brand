import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { Button, Tag } from "@umc-product/react"

import { MyApplicationNotFoundError } from "@/api/myApplication.api"
import { myApplicationQuery } from "@/api/myApplication.queries"
import { NoticeDetailCard } from "@/pages/recruiting/_applicant/notices/-components/NoticeDetailCard"
import {
  NoticeLoadError,
  NoticeLoading,
} from "@/pages/recruiting/_applicant/notices/-components/NoticePage"

import { ApplicationResultInfo } from "./ApplicationResultInfo"
import { getRecruitmentState } from "./applicationDate"
import { APPLICATION_MESSAGES } from "./applicationMessages"

interface AppliedNoticeViewProps {
  applicationId: string
}

// Figma 2602:251937 지원한 공고 상세 본문
export function AppliedNoticeView({ applicationId }: AppliedNoticeViewProps) {
  const navigate = useNavigate()
  const { data: application, error } = useQuery(
    myApplicationQuery(applicationId),
  )
  const recruitment =
    application && getRecruitmentState(application.notice.documentEndAt)

  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-16)">
      {application && recruitment ? (
        <NoticeDetailCard
          headerAside={
            // Figma 2210:341101 결과와 모집 상태 사이 16
            <div className="flex shrink-0 items-center gap-(--umc-spacing-gap-16)">
              <ApplicationResultInfo
                result={application.result}
                submittedAt={application.submittedAt}
              />
              <Tag
                color={recruitment.status === "open" ? "brand" : "neutral"}
                size="md"
                variant="weak"
              >
                {recruitment.label}
              </Tag>
            </div>
          }
          notice={application.notice}
          parts={application.part ? [application.part] : []}
        />
      ) : error ? (
        <NoticeLoadError>
          {error instanceof MyApplicationNotFoundError
            ? APPLICATION_MESSAGES.notFound
            : APPLICATION_MESSAGES.loadError}
        </NoticeLoadError>
      ) : (
        <NoticeLoading>{APPLICATION_MESSAGES.loading}</NoticeLoading>
      )}

      {/* Figma 2210:343353 버튼 줄: 좌우 여백 12 */}
      <div className="flex justify-between px-(--umc-spacing-padding-12)">
        <Button
          color="neutral"
          onClick={() => void navigate({ to: "/recruiting/applications" })}
          size="md"
          variant="weak"
        >
          이전
        </Button>
        {application && (
          <Button
            className="w-[200px]"
            color="brand"
            onClick={() =>
              void navigate({
                to: "/recruiting/applications/$applicationId/form",
                params: { applicationId },
              })
            }
            size="md"
            variant="weak"
          >
            제출한 지원서 보기
          </Button>
        )}
      </div>
    </div>
  )
}
