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

import { myInfoQuery } from "@/api/member.queries"
import { type MyInfo } from "@/api/member.types"
import { getSsoClient, hasStoredSsoToken } from "@/auth/sso-client"

function readHasStoredSsoToken(): boolean {
  try {
    return hasStoredSsoToken()
  } catch {
    // 등록되지 않은 origin(예: vite preview)에서는 SSO 클라이언트를 만들 수 없으므로 비로그인으로 본다
    return false
  }
}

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

  const hasToken = readHasStoredSsoToken()
  const { data: me } = useQuery({
    ...myInfoQuery(),
    enabled: hasToken,
  })
  const isLoggedIn = hasToken && Boolean(me)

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
          {isLoggedIn && me ? (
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
      // 기본 로고를 유지한다 ("recruiting" 컨텍스트는 디자인 시스템에 별도 요청 예정)
      logo={<HeaderHomeLink href="/recruiting" />}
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
