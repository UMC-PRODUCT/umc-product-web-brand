import { createFileRoute, Outlet } from "@tanstack/react-router"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId",
)({
  component: GenerationSettingsLayout,
})

function GenerationSettingsLayout() {
  return <Outlet />
}
