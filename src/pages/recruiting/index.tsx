import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/recruiting/")({
  beforeLoad: () => {
    throw redirect({ to: "/recruiting/guide", replace: true })
  },
})
