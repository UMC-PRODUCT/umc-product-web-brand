import { createFileRoute, redirect } from "@tanstack/react-router"

import { ClosedNoticeView } from "../../-components/ClosedNoticeView"
import { NoticePage } from "../../-components/NoticePage"
import { NOTICE_MESSAGES } from "../../-components/noticeMessages"

export const Route = createFileRoute(
  "/recruiting/_applicant/notices/closed/$noticeId/",
)({
  // 본문은 로그인해야 볼 수 있다. 토큰이 있는지만 보고, 만료는 API 클라이언트가 처리한다.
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
  const { noticeId } = Route.useParams()

  return (
    <NoticePage
      description={NOTICE_MESSAGES.closed.description}
      title={NOTICE_MESSAGES.closed.title}
    >
      <ClosedNoticeView noticeId={noticeId} showsBackButton />
    </NoticePage>
  )
}
