import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/chapters/",
)({
  component: ChaptersPage,
})

function ChaptersPage() {
  return <h1>지부 관리</h1>
}
