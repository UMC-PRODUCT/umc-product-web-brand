import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/recruiting/")({
  component: RecruitingPage,
})

function RecruitingPage() {
  return <h1>리크루팅</h1>
}
