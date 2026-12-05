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
}

// Figma: Web/Side Navigation(216px) + Contents Area. 본문 여백은 화면마다 달라 각 화면이 정한다
// (설정 48·64, 모집 관리 48·32)
export function AdminSidebarLayout({
  title,
  items,
  label,
  breadcrumbPrefix,
}: AdminSidebarLayoutProps) {
  const pathname = useLocation({ select: (location) => location.pathname })
  const breadcrumbs = [
    ...breadcrumbPrefix,
    ...getActiveNavTrail(items, pathname),
  ]

  return (
    <div className="flex flex-1">
      {/* 디자인 시스템 SideNavigation은 width 100%라 폭은 감싸는 쪽이 정한다. Figma Web/Side Navigation 216px */}
      <div className="w-[216px] shrink-0">
        <SideNavigation
          aria-label={label}
          currentPath={pathname}
          items={items}
          title={title}
        />
      </div>
      <main className="min-w-0 flex-1">
        <AdminBreadcrumbsProvider value={breadcrumbs}>
          <Outlet />
        </AdminBreadcrumbsProvider>
      </main>
    </div>
  )
}
