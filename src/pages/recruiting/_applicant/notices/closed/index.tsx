import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/recruiting/_applicant/notices/closed/")({
  component: ClosedNoticesPage,
})

function ClosedNoticesPage() {
  return <h1>마감된 공고</h1>
}
