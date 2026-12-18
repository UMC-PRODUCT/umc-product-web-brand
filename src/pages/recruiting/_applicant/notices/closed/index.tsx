import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { closedNoticesQuery } from "@/api/notice.queries"
import { useApplicantSession } from "@/components/recruiting/useApplicantSession"

import { ClosedNoticeView } from "../-components/ClosedNoticeView"
import { NoticeEmpty } from "../-components/NoticeEmpty"
import { NoticeListItem } from "../-components/NoticeListItem"
import {
  NoticeLoadError,
  NoticeLoading,
  NoticePage,
} from "../-components/NoticePage"
import { NOTICE_MESSAGES } from "../-components/noticeMessages"
import { parseNoticeListSearch } from "../-components/noticeSearch"
import { PublicNoticeList } from "../-components/PublicNoticeList"

const MESSAGES = NOTICE_MESSAGES.closed

export const Route = createFileRoute("/recruiting/_applicant/notices/closed/")({
  validateSearch: parseNoticeListSearch,
  component: ClosedNoticesPage,
})

function ClosedNoticesPage() {
  const session = useApplicantSession()
  const { page = 1 } = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <NoticePage description={MESSAGES.description} title={MESSAGES.title}>
      {session.status === "checking" ? (
        <NoticeLoading>{MESSAGES.loading}</NoticeLoading>
      ) : session.status === "signed-in" ? (
        <MySchoolClosedNotices />
      ) : (
        <PublicNoticeList
          onPageChange={(next) =>
            void navigate({
              search: { page: next > 1 ? next : undefined },
              replace: true,
              resetScroll: false,
            })
          }
          page={page}
          status="closed"
        />
      )}
    </NoticePage>
  )
}

// 로그인하면 소속 학교의 마감 공고만 보여 준다. 1건이면 본문을 바로, 2건 이상이면 목록을 둔다
function MySchoolClosedNotices() {
  const { data: notices, isPending, isError } = useQuery(closedNoticesQuery())

  if (isPending) return <NoticeLoading>{MESSAGES.loading}</NoticeLoading>
  if (isError) return <NoticeLoadError>{MESSAGES.loadError}</NoticeLoadError>

  const [firstNotice] = notices
  if (!firstNotice) return <NoticeEmpty message={MESSAGES.empty} />
  if (notices.length === 1) {
    return <ClosedNoticeView noticeId={firstNotice.noticeId} />
  }
  return (
    <ul className="flex flex-col gap-(--umc-spacing-gap-12)">
      {notices.map((notice) => (
        <li key={notice.noticeId}>
          <NoticeListItem notice={notice} status="closed" />
        </li>
      ))}
    </ul>
  )
}
