import { PeoplePictogram } from "@umc-product/icons"
import { type SideNavigationItem } from "@umc-product/react"

// 지원자 기수 API가 없어 임시 값
export const APPLICANT_GENERATION = 11

// 시안의 사이드바 아이콘은 모두 Pictogram/People 20px
// 픽토그램의 기본 브랜드 색 대신 사이드바가 정한 색(기본 회색, 선택한 메뉴만 브랜드 색)을 따른다
function MenuIcon() {
  return <PeoplePictogram color="currentColor" size={20} />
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
      { label: "진행 중인 공고", href: "/recruiting/notices/open" },
      { label: "마감된 공고", href: "/recruiting/notices/closed" },
    ],
  },
  {
    label: "내 지원서",
    href: "/recruiting/applications",
    icon: <MenuIcon />,
  },
]
