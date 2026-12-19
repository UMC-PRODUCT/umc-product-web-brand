import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { myApplicationsQuery } from "@/api/myApplication.queries"
import { useApplicantSession } from "@/components/recruiting/useApplicantSession"

import { NoticeEmpty } from "../notices/-components/NoticeEmpty"
import {
  NoticeLoadError,
  NoticeLoading,
  NoticePage,
} from "../notices/-components/NoticePage"
import { ApplicationListItem } from "./-components/ApplicationListItem"
import { APPLICATION_MESSAGES } from "./-components/applicationMessages"
import { LoginRequiredDialog } from "./-components/LoginRequiredDialog"

export const Route = createFileRoute("/recruiting/_applicant/applications/")({
  component: MyApplicationsPage,
})

// Figma 2210:338755(목록), 2210:338390(빈 화면).
// 시안 브레드크럼의 "진행 중인 공고"는 공고 화면에서 남은 값으로 보고 "내 지원서"만 둔다
function MyApplicationsPage() {
  const session = useApplicantSession()

  return (
    <NoticePage
      description={APPLICATION_MESSAGES.description}
      title={APPLICATION_MESSAGES.title}
    >
      {session.status === "checking" ? (
        <NoticeLoading>{APPLICATION_MESSAGES.loading}</NoticeLoading>
      ) : session.status === "signed-in" ? (
        <MyApplicationList />
      ) : (
        <LoginRequiredDialog />
      )}
    </NoticePage>
  )
}

function MyApplicationList() {
  const {
    data: applications,
    isPending,
    isError,
  } = useQuery(myApplicationsQuery())

  if (isPending) {
    return <NoticeLoading>{APPLICATION_MESSAGES.loading}</NoticeLoading>
  }
  if (isError) {
    return <NoticeLoadError>{APPLICATION_MESSAGES.loadError}</NoticeLoadError>
  }
  if (applications.length === 0) {
    return (
      // Figma 2210:338398: 높이 478 영역에서 문구 위 221, 아래 236
      <NoticeEmpty
        className="pt-[221px] pb-[236px]"
        message={APPLICATION_MESSAGES.empty}
      />
    )
  }
  return (
    <ul className="flex flex-col gap-(--umc-spacing-gap-16)">
      {applications.map((application) => (
        <li key={application.applicationId}>
          <ApplicationListItem application={application} />
        </li>
      ))}
    </ul>
  )
}
