import { type BreadcrumbItem } from "@umc-product/react"
import { type ReactNode } from "react"

import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

interface NoticePageProps {
  title: string
  description?: string
  // 사이드바 메뉴보다 깊은 화면만 넘긴다. 없으면 레이아웃이 정한 브레드크럼을 쓴다
  breadcrumbs?: BreadcrumbItem[]
  children?: ReactNode
}

// 모집 공고와 내 지원서 화면들의 공통 틀.
// Figma 1766:278521 Contents Area 여백 48 120 80 32, 본문 최대 폭 1072
export function NoticePage({
  title,
  description,
  breadcrumbs,
  children,
}: NoticePageProps) {
  return (
    <div className="pt-(--umc-spacing-padding-48) pr-[120px] pb-[80px] pl-(--umc-spacing-padding-32)">
      <div className="flex max-w-[1072px] flex-col gap-(--umc-spacing-gap-32)">
        <RecruitingPageHeader
          breadcrumbs={breadcrumbs}
          description={description}
          title={title}
        />
        {children}
      </div>
    </div>
  )
}

interface NoticeMessageProps {
  children: string
}

export function NoticeLoading({ children }: NoticeMessageProps) {
  return (
    <p
      className="py-16 text-center text-body-1-medium text-neutral-weak-500"
      role="status"
    >
      {children}
    </p>
  )
}

export function NoticeLoadError({ children }: NoticeMessageProps) {
  return (
    <p
      className="py-16 text-center text-body-1-medium text-neutral-weak-500"
      role="alert"
    >
      {children}
    </p>
  )
}
