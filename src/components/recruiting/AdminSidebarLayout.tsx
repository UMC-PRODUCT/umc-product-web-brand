import { Outlet, useLocation } from "@tanstack/react-router"
import { SideNavigation, type SideNavigationItem } from "@umc-product/react"

interface AdminSidebarLayoutProps {
  title: string
  items: SideNavigationItem[]
  label: string
}

// Figma: Web/Side Navigation(216px) + Contents Area. 본문 여백은 화면마다 달라 각 화면이 정한다
// (설정 48·64, 모집 관리 48·32)
export function AdminSidebarLayout({
  title,
  items,
  label,
}: AdminSidebarLayoutProps) {
  const pathname = useLocation({ select: (location) => location.pathname })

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
        <Outlet />
      </main>
    </div>
  )
}
