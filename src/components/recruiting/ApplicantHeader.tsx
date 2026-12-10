import { useLocation } from "@tanstack/react-router"
import { HeaderDesktop, HeaderHomeLink } from "@umc-product/react"

// Figma 지원자 화면 Web/Header/Desktop (Mode=Light): 상단 내비게이션 탭(리크루팅/설정)은 두지 않는다.
// Figma에는 문의사항과 프로필이 있으나 지원자는 로그인하지 않고 문의사항 이동 경로도 미정이라 actions는 비워 둔다
export function ApplicantHeader() {
  const pathname = useLocation({ select: (location) => location.pathname })

  return (
    <HeaderDesktop
      currentPath={pathname}
      // 리크루팅 로고("UMC RECRUITING 11TH")는 디자인 시스템에 없어 정해질 때까지 기본 로고를 쓴다
      logo={<HeaderHomeLink href="/recruiting" />}
    />
  )
}
