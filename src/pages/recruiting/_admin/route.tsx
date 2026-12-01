import { createFileRoute, Outlet } from "@tanstack/react-router"

export const Route = createFileRoute("/recruiting/_admin")({
  component: AdminLayout,
})

function AdminLayout() {
  return <Outlet />
}
