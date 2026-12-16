import { cn } from "@/utils/cn"

const FRACTION_BEYOND_MILLISECONDS = /(\.\d{3})\d+/

function padTwoDigits(value: number) {
  return String(value).padStart(2, "0")
}

export function parseInstant(value: string) {
  return new Date(value.replace(FRACTION_BEYOND_MILLISECONDS, "$1"))
}

export function formatCurriculumTimestamp(value: string) {
  const date = parseInstant(value)
  const year = String(date.getFullYear()).slice(-2)
  const month = padTwoDigits(date.getMonth() + 1)
  const day = padTwoDigits(date.getDate())
  const hours = padTwoDigits(date.getHours())
  const minutes = padTwoDigits(date.getMinutes())
  return `${year}-${month}-${day} ${hours}:${minutes}`
}

interface CurriculumTimestampProps {
  label: string
  value: string
  highlighted?: boolean
}

export function CurriculumTimestamp({
  label,
  value,
  highlighted = false,
}: CurriculumTimestampProps) {
  return (
    <p
      className={cn(
        "flex items-center gap-1 text-caption-2-medium",
        highlighted ? "text-red-500" : "text-teal-grey-400",
      )}
    >
      <span>{label}</span>
      <time dateTime={parseInstant(value).toISOString()}>
        {formatCurriculumTimestamp(value)}
      </time>
    </p>
  )
}
