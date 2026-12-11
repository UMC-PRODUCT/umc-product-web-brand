import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/recruiting/_applicant/notices/")({
  beforeLoad: () => {
    throw redirect({ to: "/recruiting/notices/open", replace: true })
  },
})
