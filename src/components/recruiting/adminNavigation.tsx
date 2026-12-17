import { PeoplePictogram } from "@umc-product/icons"
import {
  type BreadcrumbItem,
  isActivePath,
  type NavItem,
  type SideNavigationItem,
} from "@umc-product/react"

import { canViewPage } from "@/pages/recruiting/-permission/permission"
import { type Viewer } from "@/pages/recruiting/-permission/roles"

// 상단 "설정" 탭과 브레드크럼 "기수 설정"이 가는 기수 목록. 권한마다 보이는 기수와 버튼이 다르다
export const GENERATION_LIST_PATH = "/recruiting/settings/generations"

// 운영진 헤더의 상단 탭. Figma Web/Header/Desktop의 Navigation (리크루팅, 설정)
export const ADMIN_TOP_NAV_ITEMS: NavItem[] = [
  { label: "리크루팅", href: "/recruiting/manage" },
  { label: "설정", href: GENERATION_LIST_PATH },
]

// 시안의 사이드바 아이콘은 모두 Pictogram/People 20px
// 픽토그램의 기본 브랜드 색 대신 사이드바가 정한 색(기본 회색, 선택한 메뉴만 브랜드 색)을 따른다
function MenuIcon() {
  return <PeoplePictogram color="currentColor" size={20} />
}

const MANAGE_MENUS = [
  {
    page: "questions",
    label: "모집 문항 설정",
    href: "/recruiting/manage/questions",
  },
  {
    page: "notices",
    label: "모집 목록 보기",
    href: "/recruiting/manage/notices",
  },
  {
    page: "headcount",
    label: "모집 인원 계산",
    href: "/recruiting/manage/headcount",
  },
] as const

// 리크루팅 사이드바. 시안에는 대시보드, 평가 관리, 히스토리도 있지만
// 아직 라우트가 없어 넣지 않는다. 라우트가 생기면 여기에 한 줄씩 추가한다
export function getManageNavigation(viewer: Viewer): SideNavigationItem[] {
  const children = MANAGE_MENUS.filter(({ page }) =>
    canViewPage(viewer, page),
  ).map(({ label, href }) => ({ label, href }))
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

// 현재 경로에 해당하는 사이드바 메뉴를 브레드크럼으로 바꾼다. SideNavigation처럼 가장 긴 경로
// 하나를 고르고, 그룹 안 메뉴면 그룹 이름(링크 없음)을 앞에 붙인다
export function getActiveNavTrail(
  items: SideNavigationItem[],
  pathname: string,
): BreadcrumbItem[] {
  let trail: BreadcrumbItem[] = []
  let matchedLength = -1
  for (const item of items) {
    const links =
      "children" in item
        ? item.children.map((link) => ({ group: item.label, link }))
        : [{ group: undefined, link: item }]
    for (const { group, link } of links) {
      if (!isActivePath(pathname, link.href)) continue
      if (link.href.length <= matchedLength) continue
      matchedLength = link.href.length
      trail = [
        ...(group === undefined ? [] : [{ label: group }]),
        { label: link.label, href: link.href },
      ]
    }
  }
  return trail
}

// 리크루팅 화면 브레드크럼의 앞부분. 시안: 리크루팅 > 모집 관리 > 모집 인원 계산
export const MANAGE_BREADCRUMB_PREFIX: BreadcrumbItem[] = [
  { label: "리크루팅" },
]

// 설정 화면 브레드크럼의 앞부분. 시안: 설정 > 기수 설정 > 11기 > 학교 관리
// 기수 번호를 모르면(기수 API 전) 기수 칸을 뺀다
export function getSettingsBreadcrumbPrefix(
  generationId: string,
  generation: string,
): BreadcrumbItem[] {
  return [
    { label: "설정" },
    { label: "기수 설정", href: GENERATION_LIST_PATH },
    ...(generation
      ? [
          {
            label: `${generation}기`,
            href: `${GENERATION_LIST_PATH}/${generationId}`,
          },
        ]
      : []),
  ]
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
