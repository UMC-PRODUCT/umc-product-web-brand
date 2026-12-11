import { createFileRoute } from "@tanstack/react-router"

import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

export const Route = createFileRoute("/recruiting/_applicant/guide/")({
  component: GuidePage,
})

// 지원 방법 본문은 후속 작업으로 미루고 페이지 헤더만 먼저 둔다
function GuidePage() {
  return (
    // Figma 1766:278521 Contents Area 여백 48 120 80 32, 본문 최대 폭 1072
    <div className="pt-(--umc-spacing-padding-48) pr-[120px] pb-[80px] pl-(--umc-spacing-padding-32)">
      <div className="max-w-[1072px]">
        <RecruitingPageHeader title="지원 방법" />
      </div>
    </div>
  )
}
