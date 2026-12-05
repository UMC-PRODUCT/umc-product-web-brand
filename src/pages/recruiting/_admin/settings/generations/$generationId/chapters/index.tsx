import { createFileRoute } from "@tanstack/react-router"

import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { cn } from "@/utils/cn"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/chapters/",
)({
  component: ChaptersPage,
})

function ChaptersPage() {
  return (
    <div
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32)",
        // Figma 설정 - 지부 관리 Contents Area: 48 60 80 32
        "pt-(--umc-spacing-padding-48) pr-[60px] pb-[80px] pl-(--umc-spacing-padding-32)",
      )}
    >
      {/* 시안의 지부 생성, 초기화, 저장하기 버튼은 지부 관리 화면 작업에서 actions로 붙인다 */}
      <RecruitingPageHeader
        description="지부를 생성하고 원하는 학교를 끌어다 소속 학교로 배정해요."
        title="지부 관리"
      />
    </div>
  )
}
