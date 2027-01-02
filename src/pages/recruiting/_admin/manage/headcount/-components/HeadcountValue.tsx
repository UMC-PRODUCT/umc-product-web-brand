import { cn } from "@/utils/cn"

interface HeadcountValueProps {
  count: number
  prefix?: string
  numberClassName: string
  unitClassName: string
  className?: string
}

export function formatCount(count: number) {
  return count.toLocaleString("ko-KR")
}

const UNKNOWN_APPLICANT_COUNT = "-"

export function formatApplicantCount(count: number | null) {
  return count === null ? UNKNOWN_APPLICANT_COUNT : formatCount(count)
}

export function describeApplicantCount(count: number | null) {
  return count === null ? "지원자 수 집계 전" : `지원자 ${formatCount(count)}명`
}

interface QuotaRatioValueProps {
  quota: number
  applicantCount: number | null
  numberClassName: string
  unitClassName: string
}

export function QuotaRatioValue({
  quota,
  applicantCount,
  numberClassName,
  unitClassName,
}: QuotaRatioValueProps) {
  return (
    <span className="inline-flex items-center gap-px">
      <span className={numberClassName}>
        {`${formatCount(quota)}/${formatApplicantCount(applicantCount)}`}
      </span>
      <span className={unitClassName}>명</span>
    </span>
  )
}

export function HeadcountValue({
  count,
  prefix,
  numberClassName,
  unitClassName,
  className,
}: HeadcountValueProps) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)}>
      {prefix && <span className={numberClassName}>{prefix}</span>}
      <span className={numberClassName}>{formatCount(count)}</span>
      <span className={unitClassName}>명</span>
    </span>
  )
}
