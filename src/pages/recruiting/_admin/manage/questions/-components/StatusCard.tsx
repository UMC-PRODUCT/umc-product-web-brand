import { type ReactNode } from "react"

interface StatusCardProps {
  message: string
  role: "status" | "alert"
  action?: ReactNode
}

export function StatusCard({ message, role, action }: StatusCardProps) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-(--umc-radius-14) border border-neutral-weaker-100 bg-white py-20">
      <p className="text-body-3-medium text-teal-grey-600" role={role}>
        {message}
      </p>
      {action}
    </div>
  )
}
