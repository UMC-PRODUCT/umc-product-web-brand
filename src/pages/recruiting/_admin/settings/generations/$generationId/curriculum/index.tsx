import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/curriculum/",
)({
  component: CurriculumPage,
})

function CurriculumPage() {
  return <h1>커리큘럼</h1>
}
