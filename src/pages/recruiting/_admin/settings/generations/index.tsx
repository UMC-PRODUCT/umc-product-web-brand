import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/",
)({
  component: GenerationsPage,
})

function GenerationsPage() {
  return <h1>기수 목록</h1>
}
