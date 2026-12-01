import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/schools/",
)({
  component: SchoolsPage,
})

function SchoolsPage() {
  return <h1>학교 관리</h1>
}
