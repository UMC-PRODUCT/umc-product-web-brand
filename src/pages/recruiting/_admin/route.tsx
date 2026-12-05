import {
  createFileRoute,
  type ErrorComponentProps,
  Outlet,
  redirect,
  useRouter,
} from "@tanstack/react-router"

import { getServerErrorMessage } from "@/api/errors"
import { AuthBusyPage, AuthErrorPage } from "@/components/auth/AuthStatusPage"
import { Footer } from "@/components/footer/Footer"
import { AdminHeader } from "@/components/recruiting/AdminHeader"

import { AdminForbiddenError } from "./-guard/admin-access"
import { getAdminAccessErrorKind } from "./-guard/admin-access-error"

export const Route = createFileRoute("/recruiting/_admin")({
  // 운영진 화면 진입 가드. 하위 화면은 context.viewer로 화면별 권한을 판단한다
  beforeLoad: async ({ context, location }) => {
    // beforeLoad는 코드 분할되지 않는다. SSO 패키지와 axios가 랜딩 첫 번들에 들어가지 않게 여기서 불러온다
    const { loadAdminAccess } = await import("./-guard/load-admin-access")
    const access = await loadAdminAccess(context.queryClient)
    if (access.status === "signed-out") {
      throw redirect({
        to: "/login",
        search: { redirect: location.href },
        replace: true,
      })
    }
    if (access.status === "forbidden") throw new AdminForbiddenError()
    return { viewer: access.viewer }
  },
  pendingComponent: () => (
    <AuthBusyPage label="운영진 권한을 확인하고 있어요" />
  ),
  errorComponent: AdminAccessError,
  component: AdminLayout,
})

// Figma 운영진 화면: Web/Header/Desktop → 본문(사이드바 + Contents Area) → Footer.
// 바탕은 Semantic/Fill/Neutral/Weaker-50
function AdminLayout() {
  const { viewer } = Route.useRouteContext()

  return (
    <div className="flex min-h-dvh flex-col bg-fill-neutral-weaker-50">
      <AdminHeader viewer={viewer} />
      {/* Figma Contents Area min-height 800 */}
      <div className="flex min-h-[800px] flex-1 flex-col">
        <Outlet />
      </div>
      <Footer tone="light" />
    </div>
  )
}

function AdminAccessError({ error }: ErrorComponentProps) {
  const router = useRouter()
  const retry = () => router.invalidate()

  switch (getAdminAccessErrorKind(error)) {
    case "forbidden":
      return (
        <AuthErrorPage
          body="리크루팅 운영진으로 등록된 계정으로 로그인해 주세요."
          title="리크루팅 운영진만 볼 수 있어요"
        />
      )
    case "unregistered-origin":
      return (
        <AuthErrorPage
          body={`접속한 주소: ${window.location.origin}`}
          title="이 주소에서는 로그인할 수 없어요"
        />
      )
    case "redirecting-to-login":
      return <AuthBusyPage label="로그인 화면으로 이동하고 있어요" />
    case "session-rejected":
      return (
        <AuthErrorPage
          body="다시 시도해도 같으면 로그아웃한 뒤 다시 로그인해 주세요."
          onRetry={retry}
          title="로그인 정보를 확인하지 못했어요"
        />
      )
    case "unknown":
      return (
        <AuthErrorPage
          body={getServerErrorMessage(error) ?? "잠시 후 다시 시도해 주세요."}
          onRetry={retry}
          title="운영진 권한을 확인하지 못했어요"
        />
      )
  }
}
