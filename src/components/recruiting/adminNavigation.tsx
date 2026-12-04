import { PeoplePictogram } from "@umc-product/icons"
import { type NavItem, type SideNavigationItem } from "@umc-product/react"

import { canViewPage } from "@/pages/recruiting/-permission/permission"
import { type Viewer } from "@/pages/recruiting/-permission/roles"

// 운영진 헤더의 상단 탭. Figma Web/Header/Desktop의 Navigation (리크루팅, 설정)
export const ADMIN_TOP_NAV_ITEMS: NavItem[] = [
  { label: "리크루팅", href: "/recruiting/manage" },
  { label: "설정", href: "/recruiting/settings/generations" },
]

// 시안의 사이드바 아이콘은 모두 Pictogram/People 20px
function MenuIcon() {
  return <PeoplePictogram size={20} />
}

// 리크루팅 사이드바. 시안에는 대시보드, 모집 문항 설정, 모집 목록 보기, 평가 관리, 히스토리도 있지만
// 아직 라우트가 없어 넣지 않는다. 라우트가 생기면 여기에 한 줄씩 추가한다
export function getManageNavigation(viewer: Viewer): SideNavigationItem[] {
  const children = canViewPage(viewer, "headcount")
    ? [{ label: "모집 인원 계산", href: "/recruiting/manage/headcount" }]
    : []
  return children.length > 0
    ? [{ label: "모집 관리", icon: <MenuIcon />, children }]
    : []
}

const SETTINGS_MENUS = [
  { page: "generations", label: "기수 관리", path: "" },
  { page: "schools", label: "학교 관리", path: "/schools" },
  { page: "chapters", label: "지부 관리", path: "/chapters" },
  { page: "curriculum", label: "커리큘럼", path: "/curriculum" },
] as const

// 설정 사이드바. 볼 수 없는 메뉴(권한 none)는 숨긴다. 예: 지부장 이하는 지부 관리가 없다
export function getSettingsNavigation(
  viewer: Viewer,
  generationId: string,
): SideNavigationItem[] {
  const base = `/recruiting/settings/generations/${generationId}`
  return SETTINGS_MENUS.filter(({ page }) => canViewPage(viewer, page)).map(
    ({ label, path }) => ({
      label,
      href: `${base}${path}`,
      icon: <MenuIcon />,
    }),
  )
}

const ordinalRules = new Intl.PluralRules("en", { type: "ordinal" })
const ORDINAL_SUFFIXES: Record<Intl.LDMLPluralRule, string> = {
  zero: "th",
  one: "st",
  two: "nd",
  few: "rd",
  many: "th",
  other: "th",
}

// 사이드바 제목. 시안: "UMC 11th"
export function formatGenerationTitle(generation: string | number): string {
  const value = Number(generation)
  if (!Number.isInteger(value) || value <= 0) return "UMC"
  return `UMC ${value}${ORDINAL_SUFFIXES[ordinalRules.select(value)]}`
}
