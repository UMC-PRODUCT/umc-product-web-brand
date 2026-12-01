import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/recruiting/_applicant/notices/open/")({
  component: OpenNoticesPage,
})

function OpenNoticesPage() {
  return <h1>진행 중인 공고</h1>
}
