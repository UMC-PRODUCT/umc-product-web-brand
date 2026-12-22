import { useLocation, useNavigate } from "@tanstack/react-router"
import {
  Button,
  HeaderActionButton,
  HeaderDesktop,
  HeaderHomeLink,
  HeaderProfileMenu,
  type HeaderProfileMenuGeneration,
} from "@umc-product/react"

import { type MyInfo } from "@/api/member.types"
import { getSsoClient } from "@/auth/sso-client"

import { APPLICANT_GENERATION } from "./applicantNavigation"
import { useApplicantSession } from "./useApplicantSession"

// Figma 지원자 화면 Web/Header/Desktop (Mode=Light): 상단 내비게이션 탭(리크루팅/설정)은 두지 않는다.
// Figma .primitive/Web/Header/Actions-Desktop (Light):
// - Logged Out: 문의사항 + 로그인 버튼
// - Logged In (Show CTA Button=False): 문의사항 + 프로필 메뉴
export function ApplicantHeader() {
  const navigate = useNavigate()
  const { pathname, searchStr } = useLocation({
    select: (location) => ({
      pathname: location.pathname,
      searchStr: location.searchStr,
    }),
  })
  const currentPathWithSearch = `${pathname}${searchStr}`

  const session = useApplicantSession()

  const handleLogin = () => {
    void navigate({
      to: "/login",
      search: { redirect: currentPathWithSearch },
    })
  }

  const handleLogout = () => {
    void getSsoClient().logout({
      global: true,
      returnTo: `${window.location.origin}${currentPathWithSearch}`,
    })
  }

  return (
    <HeaderDesktop
      actions={
        <>
          {/* 문의사항 이동 경로 미정 */}
          <HeaderActionButton disabled>문의사항</HeaderActionButton>
          {session.status === "checking" ? (
            // 첫 렌더링에서 로그인 버튼이 잠깐 보이지 않게 프로필 자리만 비워 둔다.
            // 디자인 시스템 HeaderProfileMenu 트리거(.umc-header-profile 40x40px)와 같은 크기로 자리를 유지한다
            <span aria-hidden="true" className="size-[40px] shrink-0" />
          ) : session.status === "signed-in" ? (
            <ApplicantProfileMenu me={session.me} onLogout={handleLogout} />
          ) : (
            // Figma .primitive/Web/Header/Actions-Desktop (Light, Logged Out):
            // HeaderActionButton(40px)과 같은 높이의 DS Button size="sm" brand weak를 쓴다
            <Button
              color="brand"
              onClick={handleLogin}
              size="sm"
              variant="weak"
            >
              로그인
            </Button>
          )}
        </>
      }
      // 스크롤해도 헤더가 남는다. 본문보다 위, 날짜 선택 팝오버(z-50)와 디자인 시스템 모달(1100)보다 아래에 둔다
      className="sticky top-0 z-40"
      currentPath={pathname}
      // Figma Web/Header/Home Link: "UMC RECRUITING 11TH". 로그인 없이도 보이므로 사이드바와 같은 기수를 쓴다
      logo={
        <HeaderHomeLink
          context="recruiting"
          generation={APPLICANT_GENERATION}
          href="/recruiting"
        />
      }
    />
  )
}

interface ApplicantProfileMenuProps {
  me: MyInfo
  onLogout: () => void
}

function ApplicantProfileMenu({ me, onLogout }: ApplicantProfileMenuProps) {
  const current = me.currentGisuMemberInfo
  // 지원자는 기수를 전환하지 않으므로 현재 기수 항목만 비활성으로 둔다
  const generations: HeaderProfileMenuGeneration[] = current
    ? [
        {
          value: current.gisuId,
          label: `${current.generation}기`,
          disabled: true,
        },
      ]
    : []

  return (
    <HeaderProfileMenu
      generation={current?.gisuId}
      generations={generations}
      onLogout={onLogout}
      profile={{
        nickname: me.nickname ?? me.name,
        name: me.name,
        school: me.schoolName ?? "",
        imageSrc: me.profileImageLink ?? undefined,
      }}
    />
  )
}
