import { createFileRoute, Outlet } from "@tanstack/react-router"

export const Route = createFileRoute("/recruiting/_applicant")({
  component: ApplicantLayout,
})

function ApplicantLayout() {
  return <Outlet />
}
