import { createFileRoute } from "@tanstack/react-router"

import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

const PAGE_DESCRIPTION = "지부별 모집 공고를 확인하고 관리해요."

export const Route = createFileRoute("/recruiting/_admin/manage/notices/")({
  component: RecruitmentNoticesPage,
})

function RecruitmentNoticesPage() {
  return (
    <div className="px-(--umc-spacing-padding-32) pt-(--umc-spacing-padding-48) pb-[80px]">
      <div className="flex max-w-[1052px] flex-col gap-(--umc-spacing-gap-32)">
        <RecruitingPageHeader
          description={PAGE_DESCRIPTION}
          title="모집 목록 보기"
        />
      </div>
    </div>
  )
}
