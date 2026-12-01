import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/recruiting/_admin/manage/headcount/")({
  component: HeadcountPage,
})

function HeadcountPage() {
  return <h1>모집 인원 계산</h1>
}
