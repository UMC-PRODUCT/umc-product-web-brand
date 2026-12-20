import { createFileRoute } from "@tanstack/react-router"
import { type BreadcrumbItem } from "@umc-product/react"

import { requireApplicantLogin } from "../../../-components/requireApplicantLogin"
import { NoticePage } from "../../../notices/-components/NoticePage"
import {
  APPLICATION_MESSAGES,
  NOTICE_DETAIL_TITLE,
} from "../../-components/applicationMessages"

const PAGE_TITLE = "내 지원서 상세"

export const Route = createFileRoute(
  "/recruiting/_applicant/applications/$applicationId/form/",
)({
  beforeLoad: requireApplicantLogin,
  component: SubmittedApplicationPage,
})

// Figma 2210:341131. 제출한 답변은 지원하기 화면(#279)의 읽기 전용 문항으로 채우고, 지금은 페이지 헤더만 둔다
function SubmittedApplicationPage() {
  const { applicationId } = Route.useParams()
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
    />
  )
}
