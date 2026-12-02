import { describe, expect, it } from "vitest"

import {
  canAutoAssignHeadcount,
  canEditHeadcount,
  canViewPage,
  getHeadcountScope,
  getSettingsAccess,
  type PageAccess,
} from "./permission"
import { type RoleAssignment, type Viewer } from "./roles"

const OWN_CHAPTER = "chapter-own"
const OTHER_CHAPTER = "chapter-other"
const OWN_SCHOOL = "school-own"
const OTHER_SCHOOL = "school-other"

const ownSchoolInOwnChapter = { chapterId: OWN_CHAPTER, schoolId: OWN_SCHOOL }
const otherSchoolInOwnChapter = {
  chapterId: OWN_CHAPTER,
  schoolId: OTHER_SCHOOL,
}
const otherChapter = { chapterId: OTHER_CHAPTER, schoolId: OTHER_SCHOOL }

function viewerOf(...assignments: RoleAssignment[]): Viewer {
  return { assignments }
}

const superAdmin = viewerOf({ role: "SUPER_ADMIN" })
const hqLead = viewerOf({ role: "HQ_LEAD" })
const hqAdmin = viewerOf({ role: "HQ_ADMIN" })
const chapterAdmin = viewerOf({ role: "CHAPTER_ADMIN", chapterId: OWN_CHAPTER })
const schoolAdmin = viewerOf({ role: "SCHOOL_ADMIN", schoolId: OWN_SCHOOL })
const schoolStaff = viewerOf({ role: "SCHOOL_STAFF", schoolId: OWN_SCHOOL })
const nobody = viewerOf()

describe("getSettingsAccess", () => {
  it.each<[string, Viewer, PageAccess, PageAccess, PageAccess]>([
    ["SUPER_ADMIN", superAdmin, "edit", "edit", "edit"],
    ["HQ_LEAD", hqLead, "edit", "edit", "edit"],
    ["HQ_ADMIN", hqAdmin, "read", "read", "edit"],
    ["CHAPTER_ADMIN", chapterAdmin, "read", "none", "read"],
    ["SCHOOL_ADMIN", schoolAdmin, "read", "none", "read"],
    ["SCHOOL_STAFF", schoolStaff, "read", "none", "read"],
  ])(
    "%s는 기수·학교 관리가 %s, 지부 관리가 %s, 커리큘럼이 %s다",
    (_, viewer, generationsAndSchools, chapters, curriculum) => {
      expect(getSettingsAccess(viewer, "generations")).toBe(
        generationsAndSchools,
      )
      expect(getSettingsAccess(viewer, "schools")).toBe(generationsAndSchools)
      expect(getSettingsAccess(viewer, "chapters")).toBe(chapters)
      expect(getSettingsAccess(viewer, "curriculum")).toBe(curriculum)
    },
  )

  it("역할이 여럿이면 페이지마다 가장 넓은 권한을 따른다", () => {
    const viewer = viewerOf(
      { role: "CHAPTER_ADMIN", chapterId: OWN_CHAPTER },
      { role: "HQ_ADMIN" },
    )

    expect(getSettingsAccess(viewer, "chapters")).toBe("read")
    expect(getSettingsAccess(viewer, "curriculum")).toBe("edit")
  })

  it("역할이 없으면 어떤 설정 페이지도 볼 수 없다", () => {
    expect(getSettingsAccess(nobody, "curriculum")).toBe("none")
  })
})

describe("getHeadcountScope", () => {
  it.each([
    ["SUPER_ADMIN", superAdmin],
    ["HQ_LEAD", hqLead],
    ["HQ_ADMIN", hqAdmin],
    ["CHAPTER_ADMIN", chapterAdmin],
  ])("%s는 모든 지부를 본다", (_, viewer) => {
    expect(getHeadcountScope(viewer)).toEqual({ kind: "all" })
  })

  it.each([
    ["SCHOOL_ADMIN", schoolAdmin],
    ["SCHOOL_STAFF", schoolStaff],
  ])("%s는 소속 학교가 있는 지부만 본다", (_, viewer) => {
    expect(getHeadcountScope(viewer)).toEqual({
      kind: "schools",
      schoolIds: [OWN_SCHOOL],
    })
  })

  it("역할이 없으면 볼 수 없다", () => {
    expect(getHeadcountScope(nobody)).toEqual({ kind: "none" })
  })
})

describe("canEditHeadcount", () => {
  it.each([
    ["SUPER_ADMIN", superAdmin],
    ["HQ_LEAD", hqLead],
  ])("%s는 모든 지부의 인원을 고칠 수 있다", (_, viewer) => {
    expect(canEditHeadcount(viewer, otherChapter)).toBe(true)
  })

  it("HQ_ADMIN은 모든 지부를 읽기만 한다", () => {
    expect(canEditHeadcount(hqAdmin, ownSchoolInOwnChapter)).toBe(false)
  })

  it("CHAPTER_ADMIN은 본인 지부의 모든 학교를 고치고 다른 지부는 읽기만 한다", () => {
    expect(canEditHeadcount(chapterAdmin, otherSchoolInOwnChapter)).toBe(true)
    expect(canEditHeadcount(chapterAdmin, otherChapter)).toBe(false)
  })

  it.each([
    ["SCHOOL_ADMIN", schoolAdmin],
    ["SCHOOL_STAFF", schoolStaff],
  ])("%s는 본인 학교만 고친다", (_, viewer) => {
    expect(canEditHeadcount(viewer, ownSchoolInOwnChapter)).toBe(true)
    expect(canEditHeadcount(viewer, otherSchoolInOwnChapter)).toBe(false)
  })
})

describe("canAutoAssignHeadcount", () => {
  it.each([
    ["SUPER_ADMIN", superAdmin],
    ["HQ_LEAD", hqLead],
  ])("%s는 모든 지부를 자동 배정할 수 있다", (_, viewer) => {
    expect(canAutoAssignHeadcount(viewer, OTHER_CHAPTER)).toBe(true)
  })

  it("CHAPTER_ADMIN은 본인 지부만 자동 배정할 수 있다", () => {
    expect(canAutoAssignHeadcount(chapterAdmin, OWN_CHAPTER)).toBe(true)
    expect(canAutoAssignHeadcount(chapterAdmin, OTHER_CHAPTER)).toBe(false)
  })

  it.each([
    ["HQ_ADMIN", hqAdmin],
    ["SCHOOL_ADMIN", schoolAdmin],
    ["SCHOOL_STAFF", schoolStaff],
  ])("%s는 자동 배정할 수 없다", (_, viewer) => {
    expect(canAutoAssignHeadcount(viewer, OWN_CHAPTER)).toBe(false)
  })
})

describe("겸직", () => {
  it("지부장이 학교 회장을 겸해도 모집 인원 범위가 학교로 좁아지지 않는다", () => {
    const viewer = viewerOf(
      { role: "CHAPTER_ADMIN", chapterId: OWN_CHAPTER },
      { role: "SCHOOL_ADMIN", schoolId: OWN_SCHOOL },
    )

    expect(getHeadcountScope(viewer)).toEqual({ kind: "all" })
    expect(canEditHeadcount(viewer, otherSchoolInOwnChapter)).toBe(true)
    expect(canAutoAssignHeadcount(viewer, OWN_CHAPTER)).toBe(true)
  })

  it("지부장이 중앙운영국을 겸하면 모든 지부를 보지만 편집과 자동 배정은 본인 지부만 한다", () => {
    const viewer = viewerOf(
      { role: "CHAPTER_ADMIN", chapterId: OWN_CHAPTER },
      { role: "HQ_ADMIN" },
    )

    expect(getHeadcountScope(viewer)).toEqual({ kind: "all" })
    expect(canEditHeadcount(viewer, otherSchoolInOwnChapter)).toBe(true)
    expect(canEditHeadcount(viewer, otherChapter)).toBe(false)
    expect(canAutoAssignHeadcount(viewer, OWN_CHAPTER)).toBe(true)
    expect(canAutoAssignHeadcount(viewer, OTHER_CHAPTER)).toBe(false)
  })
})

describe("canViewPage", () => {
  it("교내 운영진은 지부 관리만 볼 수 없다", () => {
    expect(canViewPage(schoolStaff, "generations")).toBe(true)
    expect(canViewPage(schoolStaff, "schools")).toBe(true)
    expect(canViewPage(schoolStaff, "curriculum")).toBe(true)
    expect(canViewPage(schoolStaff, "headcount")).toBe(true)
    expect(canViewPage(schoolStaff, "chapters")).toBe(false)
  })

  it("HQ_ADMIN은 설정 페이지를 모두 볼 수 있다", () => {
    expect(canViewPage(hqAdmin, "generations")).toBe(true)
    expect(canViewPage(hqAdmin, "chapters")).toBe(true)
  })

  it("역할이 없으면 어떤 페이지도 볼 수 없다", () => {
    expect(canViewPage(nobody, "curriculum")).toBe(false)
    expect(canViewPage(nobody, "headcount")).toBe(false)
  })
})
