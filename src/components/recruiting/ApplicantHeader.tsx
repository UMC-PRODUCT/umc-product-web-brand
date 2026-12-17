import { useQuery } from "@tanstack/react-query"
import { useLocation, useNavigate } from "@tanstack/react-router"
import {
  Button,
  HeaderActionButton,
  HeaderDesktop,
  HeaderHomeLink,
  HeaderProfileMenu,
  type HeaderProfileMenuGeneration,
} from "@umc-product/react"

import { optionalMyInfoQuery } from "@/api/member.queries"
import { type MyInfo } from "@/api/member.types"
import { getSsoClient, hasStoredSsoTokenSafely } from "@/auth/sso-client"

import { APPLICANT_GENERATION } from "./applicantNavigation"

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

  const hasStoredToken = hasStoredSsoTokenSafely()
  // 내 정보 조회 오류(me가 undefined)도 비로그인과 같이 로그인 버튼을 보여 준다.
  // 시안(Actions-Desktop)에 오류 상태가 없고, SSO 세션이 살아 있으면 로그인 버튼이
  // 인증 앱을 거쳐 비밀번호 입력 없이 돌아오므로 다시 시도 역할을 한다
  const { data: me, isPending } = useQuery(optionalMyInfoQuery())
  // beforeLoad에서 토큰 갱신을 마친 뒤 헤더는 내 정보(/member/me) 응답만 기다린다.
  // 첫 렌더링에서 응답이 오기 전 로그인 버튼이 잠깐 보이지 않게 프로필 자리만 비워 둔다
  const isCheckingSession = hasStoredToken && isPending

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
          {isCheckingSession ? (
            // 디자인 시스템 HeaderProfileMenu 트리거(.umc-header-profile 40x40px)와 같은 크기로 자리를 유지한다
            <span aria-hidden="true" className="size-[40px] shrink-0" />
          ) : me ? (
            <ApplicantProfileMenu me={me} onLogout={handleLogout} />
          ) : (
            // Figma .primitive/Web/Header/Actions-Desktop (Light, Logged Out):
            // HeaderActionButton(40px)과 같은 높이의 DS Button size="sm" brand fill을 쓴다
            <Button
              color="brand"
              onClick={handleLogin}
              size="sm"
              variant="fill"
            >
              로그인
            </Button>
          )}
        </>
      }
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
