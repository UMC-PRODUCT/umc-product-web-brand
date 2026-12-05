import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { myInfoQuery } from "@/api/member.queries"
import { AdminSidebarLayout } from "@/components/recruiting/AdminSidebarLayout"
import {
  formatGenerationTitle,
  getManageNavigation,
  MANAGE_BREADCRUMB_PREFIX,
} from "@/components/recruiting/adminNavigation"

export const Route = createFileRoute("/recruiting/_admin/manage")({
  component: ManageLayout,
})

function ManageLayout() {
  const { viewer } = Route.useRouteContext()
  const { data: me } = useQuery(myInfoQuery())

  return (
    <AdminSidebarLayout
      breadcrumbPrefix={MANAGE_BREADCRUMB_PREFIX}
      items={getManageNavigation(viewer)}
      label="리크루팅 메뉴"
      title={formatGenerationTitle(me?.currentGisuMemberInfo?.generation ?? "")}
    />
  )
}
