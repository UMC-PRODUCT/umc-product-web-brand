import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/",
)({
  component: GenerationPage,
})

function GenerationPage() {
  return <h1>기수 관리</h1>
}
