import { PageHeader, type PageHeaderProps } from "@umc-product/react"
import { type ReactNode } from "react"

import { cn } from "@/utils/cn"

interface RecruitingPageHeaderProps extends PageHeaderProps {
  // 제목 영역 오른쪽 아래에 붙는 버튼 (예: 지부 관리의 지부 생성, 초기화, 저장하기)
  actions?: ReactNode
}

// 디자인 시스템 PageHeader(브레드크럼, 제목, 설명)는 버튼 자리가 없어 바깥에서 붙인다.
// Figma 지부 관리(1766:283867): 버튼은 설명 줄과 아래를 맞춰 오른쪽에 둔다
export function RecruitingPageHeader({
  actions,
  className,
  ...pageHeaderProps
}: RecruitingPageHeaderProps) {
  if (!actions) return <PageHeader className={className} {...pageHeaderProps} />

  return (
    <div className={cn("flex items-end justify-between gap-4", className)}>
      <PageHeader className="min-w-0 flex-1" {...pageHeaderProps} />
      <div className="flex shrink-0 items-center gap-2">{actions}</div>
    </div>
  )
}
