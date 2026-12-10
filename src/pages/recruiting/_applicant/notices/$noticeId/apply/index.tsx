import { createFileRoute } from "@tanstack/react-router"
import { type BreadcrumbItem } from "@umc-product/react"

import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

const PAGE_DESCRIPTION = "진행 중인 모집 공고를 확인하고 지원할 수 있어요."

// Figma 2188:294297 지원하기 페이지 헤더 브레드크럼
const APPLY_BREADCRUMBS: BreadcrumbItem[] = [
  { label: "모집 공고" },
  { label: "진행 중인 공고", href: "/recruiting/notices/open" },
  { label: "지원하기" },
]

// 로그인·지원 상태 확인 가드는 실제 지원서 작성 화면 구현 시 추가한다
export const Route = createFileRoute(
  "/recruiting/_applicant/notices/$noticeId/apply/",
)({
  component: NoticeApplyPage,
})

// Figma 2205:317720 지원서 작성 폼은 후속 작업으로 미루고 페이지 헤더만 먼저 둔다
function NoticeApplyPage() {
  return (
    // Figma 1766:278521 Contents Area 여백 48 120 80 32, 본문 최대 폭 1072
    <div className="pt-(--umc-spacing-padding-48) pr-[120px] pb-[80px] pl-(--umc-spacing-padding-32)">
      <div className="flex max-w-[1072px] flex-col gap-(--umc-spacing-gap-32)">
        <RecruitingPageHeader
          breadcrumbs={APPLY_BREADCRUMBS}
          description={PAGE_DESCRIPTION}
          title="지원하기"
        />
      </div>
    </div>
  )
}
