import { createFileRoute } from "@tanstack/react-router"

import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { useGenerationNumber } from "@/components/recruiting/useGenerationNumber"
import { cn } from "@/utils/cn"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/schools/",
)({
  component: SchoolsPage,
})

function SchoolsPage() {
  const { generationId } = Route.useParams()
  const generation = useGenerationNumber(generationId)

  return (
    <div
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32)",
        // Figma 설정 - 학교 관리 Contents Area: 48 60 80 32
        "pt-(--umc-spacing-padding-48) pr-[60px] pb-[80px] pl-(--umc-spacing-padding-32)",
      )}
    >
      <RecruitingPageHeader
        description={`UMC ${generation ? `${generation}기 ` : ""}소속의 학교 정보를 관리해요.`}
        title="학교 관리"
      />
    </div>
  )
}
