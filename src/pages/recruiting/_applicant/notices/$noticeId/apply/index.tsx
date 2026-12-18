import { useQuery } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { type BreadcrumbItem } from "@umc-product/react"
import { useEffect } from "react"

import { applicationFormQuery } from "@/api/application.queries"
import { NoticeNotFoundError } from "@/api/notice.api"
import { applyStatusQuery, noticeDetailQuery } from "@/api/notice.queries"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

import { ApplicationForm } from "../../-components/apply/ApplicationForm"
import { requireApplicantLogin } from "../../-components/apply/requireApplicantLogin"

const PAGE_DESCRIPTION = "진행 중인 모집 공고를 확인하고 지원할 수 있어요."
const LOADING_MESSAGE = "지원서 양식을 불러오고 있어요."
const LOAD_ERROR_MESSAGE = "지원서 양식을 불러오지 못했어요."
const NOT_FOUND_MESSAGE = "모집 공고를 찾을 수 없어요."

// Figma 2188:294297 지원하기 페이지 헤더 브레드크럼
const APPLY_BREADCRUMBS: BreadcrumbItem[] = [
  { label: "모집 공고" },
  { label: "진행 중인 공고", href: "/recruiting/notices/open" },
  { label: "지원하기" },
]

export const Route = createFileRoute(
  "/recruiting/_applicant/notices/$noticeId/apply/",
)({
  // 지원 가능 여부는 화면에서 확인한다
  beforeLoad: ({ location }) => requireApplicantLogin(location),
  component: NoticeApplyPage,
})

function NoticeApplyPage() {
  const { noticeId } = Route.useParams()
  const navigate = useNavigate()
  const status = useQuery(applyStatusQuery(noticeId))
  const notice = useQuery(noticeDetailQuery(noticeId))
  const form = useQuery(applicationFormQuery(noticeId))

  const isAvailable = status.data === "available"
  const mustLeave = status.data !== undefined && !isAvailable
  // 이미 지원했거나 마감된 공고는 공고 화면으로 돌려보낸다
  useEffect(() => {
    if (mustLeave) {
      void navigate({ to: "/recruiting/notices/open", replace: true })
    }
  }, [mustLeave, navigate])

  const isNotFound = notice.error instanceof NoticeNotFoundError
  const isError = status.isError || notice.isError || form.isError
  const isPending =
    status.isPending || notice.isPending || form.isPending || mustLeave

  return (
    // Figma 1766:278521 Contents Area 여백 48 120 80 32, 본문 최대 폭 1072
    <div className="pt-(--umc-spacing-padding-48) pr-[120px] pb-[80px] pl-(--umc-spacing-padding-32)">
      <div className="flex max-w-[1072px] flex-col gap-(--umc-spacing-gap-32)">
        <RecruitingPageHeader
          breadcrumbs={APPLY_BREADCRUMBS}
          description={PAGE_DESCRIPTION}
          title="지원하기"
        />

        {isError ? (
          <p
            className="py-16 text-center text-body-1-medium text-neutral-weak-500"
            role="alert"
          >
            {isNotFound ? NOT_FOUND_MESSAGE : LOAD_ERROR_MESSAGE}
          </p>
        ) : isPending ? (
          <p
            className="py-16 text-center text-body-1-medium text-neutral-weak-500"
            role="status"
          >
            {LOADING_MESSAGE}
          </p>
        ) : (
          <ApplicationForm
            form={form.data}
            notice={notice.data}
            onSubmitted={(part) =>
              void navigate({
                to: "/recruiting/notices/$noticeId/apply/complete",
                params: { noticeId },
                search: { part },
                replace: true,
              })
            }
          />
        )}
      </div>
    </div>
  )
}
