import { ChartLegend } from "@umc-product/react"

import { type AssignmentStatus } from "./headcountTypes"
import { UpdatedAtLabel } from "./UpdatedAtLabel"

export const ASSIGNMENT_STATUS_LABEL: Record<AssignmentStatus, string> = {
  unset: "TO 설정 전",
  auto: "자동 배정 중",
  manual: "임의 배정 중",
}

interface QuotaStatusBarProps {
  updatedAt: Date
  status: AssignmentStatus
}

export function QuotaStatusBar({ updatedAt, status }: QuotaStatusBarProps) {
  return (
    <div className="flex items-center justify-end gap-2 px-1">
      <UpdatedAtLabel updatedAt={updatedAt} />
      <ChartLegend
        aria-label="배정 상태"
        series={[
          {
            key: status,
            label: ASSIGNMENT_STATUS_LABEL[status],
            color: "teal-500",
          },
        ]}
      />
    </div>
  )
}
