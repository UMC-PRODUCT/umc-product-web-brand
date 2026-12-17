import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { openNoticeQuery } from "@/api/notice.queries"
import { useApplicantSession } from "@/components/recruiting/useApplicantSession"

import { NoticeEmpty } from "../-components/NoticeEmpty"
import {
  NoticeLoadError,
  NoticeLoading,
  NoticePage,
} from "../-components/NoticePage"
import { NOTICE_MESSAGES } from "../-components/noticeMessages"
import { parseNoticeListSearch } from "../-components/noticeSearch"
import { OpenNoticeView } from "../-components/OpenNoticeView"
import { PublicNoticeList } from "../-components/PublicNoticeList"

const MESSAGES = NOTICE_MESSAGES.open

export const Route = createFileRoute("/recruiting/_applicant/notices/open/")({
  validateSearch: parseNoticeListSearch,
  component: OpenNoticesPage,
})

function OpenNoticesPage() {
  const session = useApplicantSession()
  const { page = 1 } = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <NoticePage description={MESSAGES.description} title={MESSAGES.title}>
      {session.status === "checking" ? (
        <NoticeLoading>{MESSAGES.loading}</NoticeLoading>
      ) : session.status === "signed-in" ? (
        <MySchoolOpenNotice />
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
          status="open"
        />
      )}
    </NoticePage>
  )
}

// 로그인하면 소속 학교가 지금 접수 중인 공고 한 건의 본문을 바로 보여 준다
function MySchoolOpenNotice() {
  const { data: notice, isPending, isError } = useQuery(openNoticeQuery())

  if (isPending) return <NoticeLoading>{MESSAGES.loading}</NoticeLoading>
  if (isError) return <NoticeLoadError>{MESSAGES.loadError}</NoticeLoadError>
  if (!notice) return <NoticeEmpty message={MESSAGES.empty} />
  return <OpenNoticeView notice={notice} />
}
