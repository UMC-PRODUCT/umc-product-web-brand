import { createFileRoute } from "@tanstack/react-router"

import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

const PAGE_DESCRIPTION =
  "학교별 모집 공고 작성에 필요한 기본 틀을 만들고 관리해요."

export const Route = createFileRoute("/recruiting/_admin/manage/questions/")({
  component: RecruitmentQuestionsPage,
})

function RecruitmentQuestionsPage() {
  return (
    <div className="pt-(--umc-spacing-padding-48) pr-[60px] pb-[80px] pl-(--umc-spacing-padding-32)">
      <div className="flex max-w-[1132px] flex-col gap-(--umc-spacing-gap-32)">
        <RecruitingPageHeader
          description={PAGE_DESCRIPTION}
          title="모집 문항 설정"
        />
      </div>
    </div>
  )
}
