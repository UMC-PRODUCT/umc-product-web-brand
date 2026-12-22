import { useQuery } from "@tanstack/react-query"
import { useLocation } from "@tanstack/react-router"
import {
  HeaderActionButton,
  HeaderDesktop,
  HeaderHomeLink,
  HeaderProfileMenu,
  type HeaderProfileMenuGeneration,
} from "@umc-product/react"

import { myInfoQuery } from "@/api/member.queries"
import { type MyInfo } from "@/api/member.types"
import { getSsoClient } from "@/auth/sso-client"
import { type Viewer } from "@/pages/recruiting/-permission/roles"
import { canSwitchGeneration } from "@/pages/recruiting/-permission/viewer"

import { ADMIN_TOP_NAV_ITEMS } from "./adminNavigation"

interface AdminHeaderProps {
  viewer: Viewer
}

// Figma Web/Header/Desktop (Mode=Light), Logged In (Show CTA Button=False): 문의사항 + 프로필 메뉴
export function AdminHeader({ viewer }: AdminHeaderProps) {
  const pathname = useLocation({ select: (location) => location.pathname })
  // 진입 가드가 이미 받아 둔 캐시를 쓴다
  const { data: me } = useQuery(myInfoQuery())

  return (
    <HeaderDesktop
      actions={
        <>
          {/* 문의사항 이동 경로 미정 */}
          <HeaderActionButton disabled>문의사항</HeaderActionButton>
          {me && <AdminProfileMenu me={me} viewer={viewer} />}
        </>
      }
      // 스크롤해도 헤더가 남는다. 본문보다 위, 날짜 선택 팝오버(z-50)와 디자인 시스템 모달(1100)보다 아래에 둔다
      className="sticky top-0 z-40"
      currentPath={pathname}
      // Figma Web/Header/Home Link: "UMC RECRUITING 11TH". 로고를 눌렀을 때 갈 곳은 미정.
      // 현재 기수가 없으면 NaN이 되고, 디자인 시스템이 기수 줄을 빼고 "UMC RECRUITING"만 그린다
      logo={
        <HeaderHomeLink
          context="recruiting"
          generation={Number(me?.currentGisuMemberInfo?.generation)}
          href="/recruiting/manage"
        />
      }
      navItems={ADMIN_TOP_NAV_ITEMS}
    />
  )
}

interface AdminProfileMenuProps {
  me: MyInfo
  viewer: Viewer
}

function AdminProfileMenu({ me, viewer }: AdminProfileMenuProps) {
  const current = me.currentGisuMemberInfo
  // 기수 목록 API가 아직 없어 현재 기수만 보여 준다. 바꿀 수 있는 역할(canSwitchGeneration)이
  // 아니면 비활성으로 둔다. 기수 목록이 생기면 SUPER_ADMIN·HQ_LEAD에게 목록을 넘긴다
  const generations: HeaderProfileMenuGeneration[] = current
    ? [
        {
          value: current.gisuId,
          label: `${current.generation}기`,
          disabled: !canSwitchGeneration(viewer),
        },
      ]
    : []

  return (
    <HeaderProfileMenu
      generation={current?.gisuId}
      generations={generations}
      onLogout={logout}
      profile={{
        nickname: me.nickname ?? me.name,
        name: me.name,
        school: me.schoolName ?? "",
        imageSrc: me.profileImageLink ?? undefined,
      }}
    />
  )
}

// 토큰과 SSO 세션을 모두 끊고 로그인 화면으로 보낸다
function logout() {
  void getSsoClient().logout({
    global: true,
    returnTo: `${window.location.origin}/login`,
  })
}
