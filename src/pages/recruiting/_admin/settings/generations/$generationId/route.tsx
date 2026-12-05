import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { myInfoQuery } from "@/api/member.queries"
import { AdminSidebarLayout } from "@/components/recruiting/AdminSidebarLayout"
import {
  formatGenerationTitle,
  getSettingsBreadcrumbPrefix,
  getSettingsNavigation,
} from "@/components/recruiting/adminNavigation"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId",
)({
  component: GenerationSettingsLayout,
})

function GenerationSettingsLayout() {
  const { viewer } = Route.useRouteContext()
  const { generationId } = Route.useParams()
  const { data: me } = useQuery(myInfoQuery())
  const current = me?.currentGisuMemberInfo
  // 기수 목록 API가 아직 없어, 선택한 기수가 현재 기수일 때만 기수 번호("UMC 11th", "11기")를 안다
  const generation =
    current && current.gisuId === generationId ? current.generation : ""

  return (
    <AdminSidebarLayout
      breadcrumbPrefix={getSettingsBreadcrumbPrefix(generationId, generation)}
      items={getSettingsNavigation(viewer, generationId)}
      label="설정 메뉴"
      title={formatGenerationTitle(generation)}
    />
  )
}
