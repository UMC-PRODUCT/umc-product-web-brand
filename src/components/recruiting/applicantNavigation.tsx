import { PeoplePictogram } from "@umc-product/icons"
import { type SideNavigationItem } from "@umc-product/react"

// 지원자 기수 API가 없어 임시 값
export const APPLICANT_GENERATION = 11

// 시안의 사이드바 아이콘은 모두 Pictogram/People 20px
// 픽토그램의 기본 브랜드 색 대신 사이드바가 정한 색(기본 회색, 선택한 메뉴만 브랜드 색)을 따른다
function MenuIcon() {
  return <PeoplePictogram color="currentColor" size={20} />
}

const OPEN_NOTICES_PATH = "/recruiting/notices/open"
const APPLY_PATH_PATTERN = /^\/recruiting\/notices\/[^/]+\/apply(\/|$)/

// 사이드바에서 선택할 메뉴의 경로. 지원하기와 제출 완료는 메뉴 경로 아래에 있지 않지만
// 시안(Figma 2188:311973, 2586:148214)은 "진행 중인 공고"를 선택한다
export function getApplicantMenuPath(pathname: string): string {
  return APPLY_PATH_PATTERN.test(pathname) ? OPEN_NOTICES_PATH : pathname
}

// 지원자 사이드바
export const APPLICANT_NAVIGATION: SideNavigationItem[] = [
  {
    label: "지원 방법",
    href: "/recruiting/guide",
    icon: <MenuIcon />,
  },
  {
    label: "모집 공고",
    icon: <MenuIcon />,
    children: [
      { label: "진행 중인 공고", href: OPEN_NOTICES_PATH },
      { label: "마감된 공고", href: "/recruiting/notices/closed" },
    ],
  },
  {
    label: "내 지원서",
    href: "/recruiting/applications",
    icon: <MenuIcon />,
  },
]
