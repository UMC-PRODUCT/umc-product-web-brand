import { createFileRoute } from "@tanstack/react-router"

import { AdminSidebarLayout } from "@/components/recruiting/AdminSidebarLayout"
import {
  formatGenerationTitle,
  getSettingsBreadcrumbPrefix,
  getSettingsNavigation,
} from "@/components/recruiting/adminNavigation"
import { useGenerationNumber } from "@/components/recruiting/useGenerationNumber"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId",
)({
  component: GenerationSettingsLayout,
})

function GenerationSettingsLayout() {
  const { viewer } = Route.useRouteContext()
  const { generationId } = Route.useParams()
  const generation = useGenerationNumber(generationId)

  return (
    <AdminSidebarLayout
      breadcrumbPrefix={getSettingsBreadcrumbPrefix(generationId, generation)}
      items={getSettingsNavigation(viewer, generationId)}
      label="설정 메뉴"
      title={formatGenerationTitle(generation)}
    />
  )
}
