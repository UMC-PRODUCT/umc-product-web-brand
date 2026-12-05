import { PageHeader, type PageHeaderProps } from "@umc-product/react"
import { type ReactNode } from "react"

import { cn } from "@/utils/cn"

import { useAdminBreadcrumbs } from "./adminBreadcrumbs"

interface RecruitingPageHeaderProps extends PageHeaderProps {
  // 제목 영역 오른쪽 아래에 붙는 버튼 (예: 지부 관리의 지부 생성, 초기화, 저장하기)
  actions?: ReactNode
}

// 운영진 화면의 페이지 헤더. 화면은 제목, 설명, 버튼만 넘긴다.
// 브레드크럼은 사이드바 레이아웃이 정한 값을 쓰고, 더 깊은 화면(예: 워크북 편집)만 breadcrumbs로 바꾼다.
// 디자인 시스템 PageHeader는 버튼 자리가 없어 바깥에서 붙인다.
// Figma 지부 관리(1766:283867): 버튼은 설명 줄과 아래를 맞춰 오른쪽에 둔다
export function RecruitingPageHeader({
  actions,
  className,
  breadcrumbs,
  ...pageHeaderProps
}: RecruitingPageHeaderProps) {
  const layoutBreadcrumbs = useAdminBreadcrumbs()
  const header = (
    <PageHeader
      breadcrumbs={breadcrumbs ?? layoutBreadcrumbs}
      className={actions ? "min-w-0 flex-1" : className}
      {...pageHeaderProps}
    />
  )
  if (!actions) return header

  return (
    <div className={cn("flex items-end justify-between gap-4", className)}>
      {header}
      <div className="flex shrink-0 items-center gap-2">{actions}</div>
    </div>
  )
}
