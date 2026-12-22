import { StatusTag, type StatusTagColor } from "@umc-product/react"

import { type ApplicationResult } from "@/api/myApplication.types"

import { formatTimestamp } from "./applicationDate"

// Figma Recruiting/Result Tag
export const RESULT_TAG: Record<
  ApplicationResult,
  { label: string; color: StatusTagColor }
> = {
  passed: { label: "합격", color: "brand" },
  "document-passed": { label: "서류 합격", color: "brand" },
  pending: { label: "발표 전", color: "neutral" },
  failed: { label: "불합격", color: "error" },
}

interface ApplicationResultInfoProps {
  submittedAt: string
  result: ApplicationResult
}

// Figma 2606:146171 Recruiting/Result Info: 시각과 결과 사이 12, 날짜와 시간 사이 4
export function ApplicationResultInfo({
  submittedAt,
  result,
}: ApplicationResultInfoProps) {
  const { date, time } = formatTimestamp(submittedAt)
  const tag = RESULT_TAG[result]

  return (
    <div className="flex shrink-0 items-center gap-(--umc-spacing-gap-12)">
      <time
        className="flex gap-(--umc-spacing-gap-4) text-body-2-medium text-neutral-medium-600"
        dateTime={submittedAt}
      >
        <span>{date}</span> <span>{time}</span>
      </time>
      <StatusTag color={tag.color}>{tag.label}</StatusTag>
    </div>
  )
}
