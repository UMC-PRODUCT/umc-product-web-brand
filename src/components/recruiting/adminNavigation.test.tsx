import { type SideNavigationItem } from "@umc-product/react"
import { describe, expect, it } from "vitest"

import { type RoleAssignment } from "@/pages/recruiting/-permission/roles"

import {
  formatGenerationTitle,
  getActiveNavTrail,
  getManageNavigation,
  getSettingsBreadcrumbPrefix,
  getSettingsNavigation,
} from "./adminNavigation"

const viewer = (...assignments: RoleAssignment[]) => ({ assignments })

function labels(items: SideNavigationItem[]) {
  return items.flatMap((item) =>
    "children" in item
      ? [item.label, ...item.children.map((child) => child.label)]
      : [item.label],
  )
}

function hrefs(items: SideNavigationItem[]) {
  return items.flatMap((item) =>
    "children" in item ? item.children.map((child) => child.href) : [item.href],
  )
}

describe("getSettingsNavigation", () => {
  it.each([
    ["SUPER_ADMIN", viewer({ role: "SUPER_ADMIN" })],
    ["HQ_LEAD", viewer({ role: "HQ_LEAD" })],
    ["HQ_ADMIN", viewer({ role: "HQ_ADMIN" })],
    ["CHAPTER_ADMIN", viewer({ role: "CHAPTER_ADMIN", chapterId: "1" })],
  ])("%s는 메뉴 4개를 모두 본다", (_, v) => {
    expect(labels(getSettingsNavigation(v, "11"))).toEqual([
      "기수 관리",
      "학교 관리",
      "지부 관리",
      "커리큘럼",
    ])
  })

  it.each([
    ["SCHOOL_ADMIN", viewer({ role: "SCHOOL_ADMIN", schoolId: "1" })],
    ["SCHOOL_STAFF", viewer({ role: "SCHOOL_STAFF", schoolId: "1" })],
  ])("%s는 지부 관리를 보지 않는다", (_, v) => {
    expect(labels(getSettingsNavigation(v, "11"))).toEqual([
      "기수 관리",
      "학교 관리",
      "커리큘럼",
    ])
  })

  it("선택한 기수 ID로 경로를 만든다", () => {
    expect(
      hrefs(getSettingsNavigation(viewer({ role: "HQ_LEAD" }), "6")),
    ).toEqual([
      "/recruiting/settings/generations/6",
      "/recruiting/settings/generations/6/schools",
      "/recruiting/settings/generations/6/chapters",
      "/recruiting/settings/generations/6/curriculum",
    ])
  })

  it("역할이 없으면 메뉴가 없다", () => {
    expect(getSettingsNavigation(viewer(), "11")).toEqual([])
  })
})

describe("getManageNavigation", () => {
  it("교내 기타 운영진은 모집 문항 설정 없이 모집 목록 보기와 모집 인원 계산을 본다", () => {
    const items = getManageNavigation(
      viewer({ role: "SCHOOL_STAFF", schoolId: "1" }),
    )

    expect(labels(items)).toEqual([
      "모집 관리",
      "모집 목록 보기",
      "모집 인원 계산",
    ])
    expect(hrefs(items)).toEqual([
      "/recruiting/manage/notices",
      "/recruiting/manage/headcount",
    ])
  })

  it.each([
    ["HQ_LEAD", viewer({ role: "HQ_LEAD" })],
    ["HQ_ADMIN", viewer({ role: "HQ_ADMIN" })],
    ["CHAPTER_ADMIN", viewer({ role: "CHAPTER_ADMIN", chapterId: "1" })],
    ["SCHOOL_ADMIN", viewer({ role: "SCHOOL_ADMIN", schoolId: "1" })],
  ])("%s는 모집 관리 메뉴 3개를 시안 순서대로 본다", (_, v) => {
    const items = getManageNavigation(v)

    expect(labels(items)).toEqual([
      "모집 관리",
      "모집 문항 설정",
      "모집 목록 보기",
      "모집 인원 계산",
    ])
    expect(hrefs(items)).toEqual([
      "/recruiting/manage/questions",
      "/recruiting/manage/notices",
      "/recruiting/manage/headcount",
    ])
  })

  it("역할이 없으면 메뉴가 없다", () => {
    expect(getManageNavigation(viewer())).toEqual([])
  })
})

describe("formatGenerationTitle", () => {
  it.each([
    ["11", "UMC 11th"],
    [1, "UMC 1st"],
    [2, "UMC 2nd"],
    [3, "UMC 3rd"],
    [21, "UMC 21st"],
    ["", "UMC"],
    ["abc", "UMC"],
  ])("%j → %s", (input, expected) => {
    expect(formatGenerationTitle(input)).toBe(expected)
  })
})

describe("getActiveNavTrail", () => {
  const hq = viewer({ role: "HQ_LEAD" })
  const settings = getSettingsNavigation(hq, "6")

  it("모집 관리 메뉴는 그룹 이름을 앞에 붙인다", () => {
    expect(
      getActiveNavTrail(getManageNavigation(hq), "/recruiting/manage/notices"),
    ).toEqual([
      { label: "모집 관리" },
      { label: "모집 목록 보기", href: "/recruiting/manage/notices" },
    ])
  })

  it("하위 경로에서는 가장 긴 경로의 메뉴 하나만 고른다", () => {
    expect(
      getActiveNavTrail(
        settings,
        "/recruiting/settings/generations/6/chapters",
      ),
    ).toEqual([
      {
        label: "지부 관리",
        href: "/recruiting/settings/generations/6/chapters",
      },
    ])
  })

  it("기수 관리 경로에서는 기수 관리를 고른다", () => {
    expect(
      getActiveNavTrail(settings, "/recruiting/settings/generations/6"),
    ).toEqual([
      { label: "기수 관리", href: "/recruiting/settings/generations/6" },
    ])
  })

  it("그룹 안 메뉴는 그룹 이름을 링크 없이 앞에 붙인다", () => {
    expect(
      getActiveNavTrail(
        getManageNavigation(hq),
        "/recruiting/manage/headcount",
      ),
    ).toEqual([
      { label: "모집 관리" },
      { label: "모집 인원 계산", href: "/recruiting/manage/headcount" },
    ])
  })

  it("맞는 메뉴가 없으면 빈 배열이다", () => {
    expect(getActiveNavTrail(settings, "/recruiting/manage")).toEqual([])
  })
})

describe("getSettingsBreadcrumbPrefix", () => {
  it("설정 > 기수 설정(기수 목록) > 11기(기수 관리)", () => {
    expect(getSettingsBreadcrumbPrefix("6", "11")).toEqual([
      { label: "설정" },
      { label: "기수 설정", href: "/recruiting/settings/generations" },
      { label: "11기", href: "/recruiting/settings/generations/6" },
    ])
  })

  it("기수 번호를 모르면 기수 칸을 뺀다", () => {
    expect(getSettingsBreadcrumbPrefix("6", "")).toEqual([
      { label: "설정" },
      { label: "기수 설정", href: "/recruiting/settings/generations" },
    ])
  })
})
