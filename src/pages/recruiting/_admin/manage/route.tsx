import { createFileRoute, Outlet } from "@tanstack/react-router"

export const Route = createFileRoute("/recruiting/_admin/manage")({
  component: ManageLayout,
})

function ManageLayout() {
  return <Outlet />
}
