import { createFileRoute, Outlet } from "@tanstack/react-router"
import { LinkProvider } from "@umc-product/react"

import { RouterLink } from "@/components/recruiting/RouterLink"

export const Route = createFileRoute("/recruiting")({
  head: () => ({ meta: [{ title: "리크루팅 | UMC" }] }),
  component: RecruitingLayout,
})

function RecruitingLayout() {
  return (
    <LinkProvider component={RouterLink}>
      <Outlet />
    </LinkProvider>
  )
}
