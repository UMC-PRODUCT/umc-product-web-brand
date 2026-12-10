import { createFileRoute } from "@tanstack/react-router"

import { Footer } from "@/components/footer/Footer"
import { AdminSidebarLayout } from "@/components/recruiting/AdminSidebarLayout"
import { ApplicantHeader } from "@/components/recruiting/ApplicantHeader"
import { formatGenerationTitle } from "@/components/recruiting/adminNavigation"
import {
  APPLICANT_GENERATION,
  APPLICANT_NAVIGATION,
} from "@/components/recruiting/applicantNavigation"

// 지원자 화면은 로그인 없이 진입하므로 인증 가드를 두지 않는다
export const Route = createFileRoute("/recruiting/_applicant")({
  component: ApplicantLayout,
})

// Figma 지원자 화면: Web/Header/Desktop → 본문(사이드바 + Contents Area) → Footer.
// 바탕은 Semantic/Fill/Neutral/Weaker-50
function ApplicantLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-fill-neutral-weaker-50">
      <ApplicantHeader />
      {/* Figma Contents Area min-height 800 */}
      <div className="flex min-h-[800px] flex-1 flex-col">
        <AdminSidebarLayout
          breadcrumbPrefix={[]}
          items={APPLICANT_NAVIGATION}
          label="지원자 메뉴"
          title={formatGenerationTitle(APPLICANT_GENERATION)}
        />
      </div>
      <Footer tone="light" />
    </div>
  )
}
