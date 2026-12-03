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
