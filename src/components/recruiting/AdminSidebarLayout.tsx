import { Outlet, useLocation } from "@tanstack/react-router"
import {
  type BreadcrumbItem,
  SideNavigation,
  type SideNavigationItem,
} from "@umc-product/react"

import { AdminBreadcrumbsProvider } from "./adminBreadcrumbs"
import { getActiveNavTrail } from "./adminNavigation"

interface AdminSidebarLayoutProps {
  title: string
  items: SideNavigationItem[]
  label: string
  // 브레드크럼에서 현재 메뉴 앞에 붙는 부분 (예: 설정 > 기수 설정 > 11기)
  breadcrumbPrefix: BreadcrumbItem[]
  // 주소와 다른 메뉴를 선택해야 할 때만 넘긴다. 브레드크럼은 그대로 주소를 따른다
  menuPath?: string
}

// Figma: Web/Side Navigation(216px) + Contents Area. 본문 여백은 화면마다 달라 각 화면이 정한다
// (설정 48·64, 모집 관리 48·32)
export function AdminSidebarLayout({
  title,
  items,
  label,
  breadcrumbPrefix,
  menuPath,
}: AdminSidebarLayoutProps) {
  const pathname = useLocation({ select: (location) => location.pathname })
  const breadcrumbs = [
    ...breadcrumbPrefix,
    ...getActiveNavTrail(items, pathname),
  ]

  return (
    <div className="flex flex-1">
      {/* 디자인 시스템 SideNavigation은 width 100%라 폭은 감싸는 쪽이 정한다. Figma Web/Side Navigation 216px.
          메뉴가 고정되어도 구분선은 본문 끝까지 이어지도록 테두리는 바깥 칸에 둔다 */}
      <div className="w-[216px] shrink-0 border-neutral-weak-200 border-r">
        {/* 스크롤해도 메뉴가 헤더 아래에 남는다. 화면이 낮아 다 보이지 않으면 메뉴 안에서 스크롤한다 */}
        <div className="sticky top-(--umc-layout-header-height) max-h-[calc(100dvh-var(--umc-layout-header-height))] overflow-y-auto">
          <SideNavigation
            aria-label={label}
            className="border-r-0"
            currentPath={menuPath ?? pathname}
            items={items}
            title={title}
          />
        </div>
      </div>
      <main className="min-w-0 flex-1">
        <AdminBreadcrumbsProvider value={breadcrumbs}>
          <Outlet />
        </AdminBreadcrumbsProvider>
      </main>
    </div>
  )
}
