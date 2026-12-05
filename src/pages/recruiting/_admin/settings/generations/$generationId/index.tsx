import { createFileRoute } from "@tanstack/react-router"

import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { useGenerationNumber } from "@/components/recruiting/useGenerationNumber"
import { cn } from "@/utils/cn"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/",
)({
  component: GenerationPage,
})

function GenerationPage() {
  const { generationId } = Route.useParams()
  const generation = useGenerationNumber(generationId)

  return (
    <div
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32)",
        // Figma (중앙) 설정-기수 관리 Contents Area: 48 64 80 64
        "px-[64px] pt-(--umc-spacing-padding-48) pb-[80px]",
      )}
    >
      {/* 시안의 제목은 기수 이름("11기"). 기수 번호를 모르면(기수 API 전) 메뉴 이름을 쓴다 */}
      <RecruitingPageHeader
        description="생성된 기수의 정보를 확인하고 수정하거나 삭제할 수 있어요."
        title={generation ? `${generation}기` : "기수 관리"}
      />
    </div>
  )
}
