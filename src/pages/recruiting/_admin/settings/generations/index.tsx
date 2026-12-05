import { createFileRoute } from "@tanstack/react-router"

import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { cn } from "@/utils/cn"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/",
)({
  component: GenerationsPage,
})

// 사이드바가 없는 화면이라 브레드크럼을 직접 넘긴다. 시안: 설정 > 기수 설정
const BREADCRUMBS = [{ label: "설정" }, { label: "기수 설정" }]

function GenerationsPage() {
  return (
    <main
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32)",
        // Figma 설정-기수 설정 Contents Area: 48 64 80 64
        "px-[64px] pt-(--umc-spacing-padding-48) pb-[80px]",
      )}
    >
      <RecruitingPageHeader
        breadcrumbs={BREADCRUMBS}
        description="UMC의 기수별 정보를 확인할 수 있어요."
        title="기수 설정"
      />
    </main>
  )
}
