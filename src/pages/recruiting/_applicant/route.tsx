import { createFileRoute, useLocation } from "@tanstack/react-router"

import { Footer } from "@/components/footer/Footer"
import { AdminSidebarLayout } from "@/components/recruiting/AdminSidebarLayout"
import { ApplicantHeader } from "@/components/recruiting/ApplicantHeader"
import { formatGenerationTitle } from "@/components/recruiting/adminNavigation"
import {
  APPLICANT_GENERATION,
  APPLICANT_NAVIGATION,
  getApplicantMenuPath,
} from "@/components/recruiting/applicantNavigation"

// 지원자 화면은 로그인 없이 진입하므로 가드는 두지 않고,
// 새로고침 직후 저장된 세션만 먼저 복원한다(Activity 루트 beforeLoad와 같은 방식)
export const Route = createFileRoute("/recruiting/_applicant")({
  // beforeLoad는 코드 분할되지 않는다. SSO 패키지가 랜딩 첫 번들에 들어가지 않게 여기서 불러온다
  beforeLoad: async () => {
    const { restoreSsoSession } = await import("@/auth/sso-client")
    await restoreSsoSession()
  },
  component: ApplicantLayout,
})

// Figma 지원자 화면: Web/Header/Desktop → 본문(사이드바 + Contents Area) → Footer.
// 바탕은 Semantic/Fill/Neutral/Weaker-50
function ApplicantLayout() {
  const menuPath = useLocation({
    select: (location) => getApplicantMenuPath(location.pathname),
  })

  return (
    <div className="flex min-h-dvh flex-col bg-fill-neutral-weaker-50">
      <ApplicantHeader />
      {/* Figma Contents Area min-height 800 */}
      <div className="flex min-h-[800px] flex-1 flex-col">
        <AdminSidebarLayout
          breadcrumbPrefix={[]}
          items={APPLICANT_NAVIGATION}
          label="지원자 메뉴"
          menuPath={menuPath}
          title={formatGenerationTitle(APPLICANT_GENERATION)}
        />
      </div>
      <Footer tone="light" />
    </div>
  )
}
