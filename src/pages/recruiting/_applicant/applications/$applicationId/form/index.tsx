import { createFileRoute, Navigate } from "@tanstack/react-router"
import { type BreadcrumbItem } from "@umc-product/react"

import { useApplicantSession } from "@/components/recruiting/useApplicantSession"

import { requireApplicantLogin } from "../../../-components/requireApplicantLogin"
import {
  NoticeLoading,
  NoticePage,
} from "../../../notices/-components/NoticePage"
import {
  APPLICATION_MESSAGES,
  NOTICE_DETAIL_TITLE,
} from "../../-components/applicationMessages"
import { SubmittedApplicationView } from "../../-components/SubmittedApplicationView"

const PAGE_TITLE = "내 지원서 상세"

export const Route = createFileRoute(
  "/recruiting/_applicant/applications/$applicationId/form/",
)({
  beforeLoad: requireApplicantLogin,
  component: SubmittedApplicationPage,
})

// Figma 2210:341131~2210:342636. 제출한 답변을 지원하기 화면의 문항 컴포넌트로 읽기 전용으로 보여 준다
function SubmittedApplicationPage() {
  const session = useApplicantSession()
  const { applicationId } = Route.useParams()

  // 토큰은 있지만 내 정보 조회가 실패하면 목록으로 보내 로그인 안내를 띄운다(지원한 공고 상세와 같다)
  if (session.status === "signed-out") {
    return <Navigate replace to="/recruiting/applications" />
  }

  const breadcrumbs: BreadcrumbItem[] = [
    { label: APPLICATION_MESSAGES.title, href: "/recruiting/applications" },
    {
      label: NOTICE_DETAIL_TITLE,
      href: `/recruiting/applications/${applicationId}`,
    },
    { label: PAGE_TITLE },
  ]

  return (
    <NoticePage
      breadcrumbs={breadcrumbs}
      description="제출이 완료된 지원서의 내용을 확인할 수 있어요. 제출 후에는 수정할 수 없어요."
      title={PAGE_TITLE}
    >
      {session.status === "checking" ? (
        <NoticeLoading>{APPLICATION_MESSAGES.answersLoading}</NoticeLoading>
      ) : (
        <SubmittedApplicationView applicationId={applicationId} />
      )}
    </NoticePage>
  )
}
