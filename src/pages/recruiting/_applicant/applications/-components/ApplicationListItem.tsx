import { Button } from "@umc-product/react"
import { useState } from "react"

import { type MyApplicationSummary } from "@/api/myApplication.types"
import { NoticeListItem } from "@/pages/recruiting/_applicant/notices/-components/NoticeListItem"

import { ApplicationResultInfo } from "./ApplicationResultInfo"
import { getRecruitmentState } from "./applicationDate"
import { InterviewGuidePanel } from "./InterviewGuidePanel"

interface ApplicationListItemProps {
  application: MyApplicationSummary
}

// Figma 2210:339007 지원 내역 한 건: 결과 줄(높이 36) + 간격 6 + 공고 카드
export function ApplicationListItem({ application }: ApplicationListItemProps) {
  const { applicationId, interview, notice, result, submittedAt } = application
  const [isInterviewOpen, setIsInterviewOpen] = useState(false)
  const recruitment = getRecruitmentState(notice.documentEndAt)

  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-6)">
      <div className="flex min-h-[36px] items-center justify-between gap-(--umc-spacing-gap-16) pl-(--umc-spacing-padding-16)">
        <ApplicationResultInfo result={result} submittedAt={submittedAt} />
        {result === "passed" && (
          // 합격자 공지사항 이동 경로 미정
          <Button color="white" disabled size="xs">
            합격자 공지사항
          </Button>
        )}
        {result === "document-passed" && (
          // 시안 주석: 면접 일정이 확정되어 전달되면 활성화한다
          <Button
            aria-haspopup="dialog"
            color="white"
            disabled={!interview}
            onClick={() => setIsInterviewOpen(true)}
            size="xs"
          >
            면접 일정 확인하기
          </Button>
        )}
      </div>

      <NoticeListItem
        link={{
          to: "/recruiting/applications/$applicationId",
          params: { applicationId },
        }}
        notice={notice}
        status={recruitment.status}
        tagLabel={recruitment.label}
      />

      {interview && (
        <InterviewGuidePanel
          interview={interview}
          onOpenChange={setIsInterviewOpen}
          open={isInterviewOpen}
        />
      )}
    </div>
  )
}
