import { createFileRoute, Navigate, redirect } from "@tanstack/react-router"

import { useApplicantSession } from "@/components/recruiting/useApplicantSession"

import { ClosedNoticeView } from "../../-components/ClosedNoticeView"
import { NoticeLoading, NoticePage } from "../../-components/NoticePage"
import { NOTICE_MESSAGES } from "../../-components/noticeMessages"

const MESSAGES = NOTICE_MESSAGES.closed

export const Route = createFileRoute(
  "/recruiting/_applicant/notices/closed/$noticeId/",
)({
  // 본문은 로그인해야 볼 수 있다. 토큰이 없으면 로그인 화면으로 보낸다.
  // beforeLoad는 코드 분할되지 않아 SSO 패키지를 여기서 불러온다
  beforeLoad: async ({ location }) => {
    const { hasStoredSsoTokenSafely } = await import("@/auth/sso-client")
    if (!hasStoredSsoTokenSafely()) {
      throw redirect({
        to: "/login",
        search: { redirect: location.pathname },
        replace: true,
      })
    }
  },
  component: ClosedNoticeDetailPage,
})

// Figma 2599:149198: 제목과 브레드크럼은 마감된 공고 목록과 같다
function ClosedNoticeDetailPage() {
  const session = useApplicantSession()
  const { noticeId } = Route.useParams()

  // 토큰은 있지만 내 정보 조회가 실패하면 헤더가 비로그인으로 바뀐다. 본문도 같은 기준을 따라
  // 비로그인 목록으로 보낸다. 로그인 화면으로 보내면 조회가 계속 실패할 때 두 화면을 오갈 수 있다
  if (session.status === "signed-out") {
    return <Navigate replace to="/recruiting/notices/closed" />
  }

  return (
    <NoticePage description={MESSAGES.description} title={MESSAGES.title}>
      {session.status === "checking" ? (
        <NoticeLoading>{MESSAGES.loading}</NoticeLoading>
      ) : (
        <ClosedNoticeView noticeId={noticeId} showsBackButton />
      )}
    </NoticePage>
  )
}
