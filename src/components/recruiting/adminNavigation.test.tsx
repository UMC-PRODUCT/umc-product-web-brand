import { type SideNavigationItem } from "@umc-product/react"
import { describe, expect, it } from "vitest"

import { type RoleAssignment } from "@/pages/recruiting/-permission/roles"

import {
  formatGenerationTitle,
  getManageNavigation,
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
  ])("%s는 메뉴 4개를 모두 본다", (_, v) => {
    expect(labels(getSettingsNavigation(v, "11"))).toEqual([
      "기수 관리",
      "학교 관리",
      "지부 관리",
      "커리큘럼",
    ])
  })

  it.each([
    ["CHAPTER_ADMIN", viewer({ role: "CHAPTER_ADMIN", chapterId: "1" })],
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
  it("운영진 역할은 모집 관리 > 모집 인원 계산을 본다", () => {
    const items = getManageNavigation(
      viewer({ role: "SCHOOL_STAFF", schoolId: "1" }),
    )

    expect(labels(items)).toEqual(["모집 관리", "모집 인원 계산"])
    expect(hrefs(items)).toEqual(["/recruiting/manage/headcount"])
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
