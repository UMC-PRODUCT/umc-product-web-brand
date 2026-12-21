import { createFileRoute, Navigate } from "@tanstack/react-router"
import { type BreadcrumbItem } from "@umc-product/react"

import { useApplicantSession } from "@/components/recruiting/useApplicantSession"

import { requireApplicantLogin } from "../../-components/requireApplicantLogin"
import { NoticeLoading, NoticePage } from "../../notices/-components/NoticePage"
import { AppliedNoticeView } from "../-components/AppliedNoticeView"
import {
  APPLICATION_MESSAGES,
  NOTICE_DETAIL_TITLE,
} from "../-components/applicationMessages"

const BREADCRUMBS: BreadcrumbItem[] = [
  { label: APPLICATION_MESSAGES.title, href: "/recruiting/applications" },
  { label: NOTICE_DETAIL_TITLE },
]

export const Route = createFileRoute(
  "/recruiting/_applicant/applications/$applicationId/",
)({
  beforeLoad: requireApplicantLogin,
  component: AppliedNoticePage,
})

// Figma 2210:339997
function AppliedNoticePage() {
  const session = useApplicantSession()
  const { applicationId } = Route.useParams()

  // 토큰은 있지만 내 정보 조회가 실패하면 목록으로 보내 로그인 안내를 띄운다.
  // 로그인 화면으로 바로 보내면 조회가 계속 실패할 때 두 화면을 오갈 수 있다
  if (session.status === "signed-out") {
    return <Navigate replace to="/recruiting/applications" />
  }

  return (
    <NoticePage breadcrumbs={BREADCRUMBS} title={NOTICE_DETAIL_TITLE}>
      {session.status === "checking" ? (
        <NoticeLoading>{APPLICATION_MESSAGES.loading}</NoticeLoading>
      ) : (
        <AppliedNoticeView applicationId={applicationId} />
      )}
    </NoticePage>
  )
}
