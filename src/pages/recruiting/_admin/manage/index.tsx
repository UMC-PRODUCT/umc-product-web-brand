import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/recruiting/_admin/manage/")({
  beforeLoad: () => {
    throw redirect({ to: "/recruiting/manage/headcount", replace: true })
  },
})
