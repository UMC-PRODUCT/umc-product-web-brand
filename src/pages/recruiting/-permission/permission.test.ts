import { describe, expect, it } from "vitest"

import {
  canEditSchool,
  canManageNotice,
  canViewPage,
  getHeadcountScope,
  getManageAccess,
  getNoticeListScope,
  getSettingsAccess,
  type PageAccess,
} from "./permission"
import { type RoleAssignment, type Viewer } from "./roles"

const OWN_CHAPTER = "chapter-own"
const OWN_SCHOOL = "school-own"
const OTHER_SCHOOL = "school-other"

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
  it.each<[string, Viewer, PageAccess, PageAccess, PageAccess, PageAccess]>([
    ["SUPER_ADMIN", superAdmin, "edit", "edit", "edit", "edit"],
    ["HQ_LEAD", hqLead, "edit", "edit", "edit", "edit"],
    ["HQ_ADMIN", hqAdmin, "read", "edit", "edit", "edit"],
    ["CHAPTER_ADMIN", chapterAdmin, "read", "read", "read", "read"],
    ["SCHOOL_ADMIN", schoolAdmin, "read", "read", "none", "read"],
    ["SCHOOL_STAFF", schoolStaff, "read", "read", "none", "read"],
  ])(
    "%s는 기수 관리가 %s, 학교 관리가 %s, 지부 관리가 %s, 커리큘럼이 %s다",
    (_, viewer, generations, schools, chapters, curriculum) => {
      expect(getSettingsAccess(viewer, "generations")).toBe(generations)
      expect(getSettingsAccess(viewer, "schools")).toBe(schools)
      expect(getSettingsAccess(viewer, "chapters")).toBe(chapters)
      expect(getSettingsAccess(viewer, "curriculum")).toBe(curriculum)
    },
  )

  it("역할이 여럿이면 페이지마다 가장 넓은 권한을 따른다", () => {
    const viewer = viewerOf(
      { role: "CHAPTER_ADMIN", chapterId: OWN_CHAPTER },
      { role: "HQ_ADMIN" },
    )

    expect(getSettingsAccess(viewer, "chapters")).toBe("edit")
    expect(getSettingsAccess(viewer, "curriculum")).toBe("edit")
  })

  it("역할이 없으면 어떤 설정 페이지도 볼 수 없다", () => {
    expect(getSettingsAccess(nobody, "curriculum")).toBe("none")
  })
})

describe("getManageAccess", () => {
  it.each<[string, Viewer, PageAccess, PageAccess]>([
    ["SUPER_ADMIN", superAdmin, "edit", "read"],
    ["HQ_LEAD", hqLead, "edit", "read"],
    ["HQ_ADMIN", hqAdmin, "edit", "read"],
    ["CHAPTER_ADMIN", chapterAdmin, "edit", "edit"],
    ["SCHOOL_ADMIN", schoolAdmin, "edit", "edit"],
    ["SCHOOL_STAFF", schoolStaff, "none", "edit"],
  ])(
    "%s는 모집 문항 설정이 %s, 모집 목록 보기가 %s다",
    (_, viewer, questions, notices) => {
      expect(getManageAccess(viewer, "questions")).toBe(questions)
      expect(getManageAccess(viewer, "notices")).toBe(notices)
    },
  )

  it("중앙 운영진이 교내 회장을 겸하면 모집 목록 보기를 관리할 수 있다", () => {
    const viewer = viewerOf(
      { role: "HQ_ADMIN" },
      { role: "SCHOOL_ADMIN", schoolId: OWN_SCHOOL },
    )

    expect(getManageAccess(viewer, "notices")).toBe("edit")
  })

  it("역할이 없으면 모집 관리 페이지를 볼 수 없다", () => {
    expect(getManageAccess(nobody, "questions")).toBe("none")
    expect(getManageAccess(nobody, "notices")).toBe("none")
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

describe("겸직", () => {
  it("지부장이 학교 회장을 겸해도 모집 인원 범위가 학교로 좁아지지 않는다", () => {
    const viewer = viewerOf(
      { role: "CHAPTER_ADMIN", chapterId: OWN_CHAPTER },
      { role: "SCHOOL_ADMIN", schoolId: OWN_SCHOOL },
    )

    expect(getHeadcountScope(viewer)).toEqual({ kind: "all" })
  })
})

describe("getNoticeListScope", () => {
  it.each([
    ["SUPER_ADMIN", superAdmin],
    ["HQ_LEAD", hqLead],
    ["HQ_ADMIN", hqAdmin],
    ["CHAPTER_ADMIN", chapterAdmin],
  ])("%s는 모든 지부의 모집 공고를 지부 탭으로 본다", (_, viewer) => {
    expect(getNoticeListScope(viewer)).toBe("all-chapters")
  })

  it("교내 회장단은 소속 지부 모집 공고만 본다", () => {
    expect(getNoticeListScope(schoolAdmin)).toBe("own-chapter")
  })

  it("지부장이 교내 회장을 겸하면 모든 지부를 본다", () => {
    const viewer = viewerOf(
      { role: "SCHOOL_ADMIN", schoolId: OWN_SCHOOL },
      { role: "CHAPTER_ADMIN", chapterId: OWN_CHAPTER },
    )

    expect(getNoticeListScope(viewer)).toBe("all-chapters")
  })
})

describe("canEditSchool", () => {
  it.each([
    ["SUPER_ADMIN", superAdmin],
    ["HQ_LEAD", hqLead],
    ["HQ_ADMIN", hqAdmin],
  ])("%s는 모든 학교를 수정할 수 있다", (_, viewer) => {
    expect(canEditSchool(viewer, OWN_SCHOOL)).toBe(true)
    expect(canEditSchool(viewer, OTHER_SCHOOL)).toBe(true)
  })

  it.each([
    ["SCHOOL_ADMIN", schoolAdmin],
    ["SCHOOL_STAFF", schoolStaff],
  ])("%s는 본인 학교만 수정할 수 있다", (_, viewer) => {
    expect(canEditSchool(viewer, OWN_SCHOOL)).toBe(true)
    expect(canEditSchool(viewer, OTHER_SCHOOL)).toBe(false)
  })

  it("CHAPTER_ADMIN은 본인이 소속된 학교만 수정할 수 있다", () => {
    const viewer = viewerOf({
      role: "CHAPTER_ADMIN",
      chapterId: OWN_CHAPTER,
      schoolId: OWN_SCHOOL,
    })

    expect(canEditSchool(viewer, OWN_SCHOOL)).toBe(true)
    expect(canEditSchool(viewer, OTHER_SCHOOL)).toBe(false)
  })

  it("CHAPTER_ADMIN의 소속 학교를 모르면 어떤 학교도 수정할 수 없다", () => {
    expect(canEditSchool(chapterAdmin, OWN_SCHOOL)).toBe(false)
    expect(canEditSchool(chapterAdmin, OTHER_SCHOOL)).toBe(false)
  })

  it("지부장이 학교 회장을 겸하면 본인 학교를 수정할 수 있다", () => {
    const viewer = viewerOf(
      { role: "CHAPTER_ADMIN", chapterId: OWN_CHAPTER },
      { role: "SCHOOL_ADMIN", schoolId: OWN_SCHOOL },
    )

    expect(canEditSchool(viewer, OWN_SCHOOL)).toBe(true)
    expect(canEditSchool(viewer, OTHER_SCHOOL)).toBe(false)
  })

  it("역할이 없으면 어떤 학교도 수정할 수 없다", () => {
    expect(canEditSchool(nobody, OWN_SCHOOL)).toBe(false)
  })
})

describe("canManageNotice", () => {
  it.each([
    ["SUPER_ADMIN", superAdmin],
    ["HQ_LEAD", hqLead],
    ["HQ_ADMIN", hqAdmin],
  ])("%s는 어떤 학교 공고도 관리하지 않는다", (_, viewer) => {
    expect(canManageNotice(viewer, OWN_SCHOOL)).toBe(false)
  })

  it.each([
    ["SCHOOL_ADMIN", schoolAdmin],
    ["SCHOOL_STAFF", schoolStaff],
  ])("%s는 본인 학교 공고만 관리한다", (_, viewer) => {
    expect(canManageNotice(viewer, OWN_SCHOOL)).toBe(true)
    expect(canManageNotice(viewer, OTHER_SCHOOL)).toBe(false)
  })

  it("CHAPTER_ADMIN은 지부의 다른 학교가 아니라 본인 소속 학교 공고만 관리한다", () => {
    const viewer = viewerOf({
      role: "CHAPTER_ADMIN",
      chapterId: OWN_CHAPTER,
      schoolId: OWN_SCHOOL,
    })

    expect(canManageNotice(viewer, OWN_SCHOOL)).toBe(true)
    expect(canManageNotice(viewer, OTHER_SCHOOL)).toBe(false)
    expect(canManageNotice(chapterAdmin, OWN_SCHOOL)).toBe(false)
  })

  it("중앙 운영진이 교내 회장을 겸하면 본인 학교 공고를 관리한다", () => {
    const viewer = viewerOf(
      { role: "HQ_ADMIN" },
      { role: "SCHOOL_ADMIN", schoolId: OWN_SCHOOL },
    )

    expect(canManageNotice(viewer, OWN_SCHOOL)).toBe(true)
    expect(canManageNotice(viewer, OTHER_SCHOOL)).toBe(false)
  })
})

describe("canViewPage", () => {
  it("교내 기타 운영진은 모집 문항 설정만 볼 수 없다", () => {
    expect(canViewPage(schoolStaff, "questions")).toBe(false)
    expect(canViewPage(schoolStaff, "notices")).toBe(true)
    expect(canViewPage(schoolStaff, "headcount")).toBe(true)
  })

  it("교내 회장단은 모집 관리 페이지를 모두 볼 수 있다", () => {
    expect(canViewPage(schoolAdmin, "questions")).toBe(true)
    expect(canViewPage(schoolAdmin, "notices")).toBe(true)
    expect(canViewPage(schoolAdmin, "headcount")).toBe(true)
  })

  it("교내 운영진은 지부 관리만 볼 수 없다", () => {
    expect(canViewPage(schoolStaff, "generations")).toBe(true)
    expect(canViewPage(schoolStaff, "schools")).toBe(true)
    expect(canViewPage(schoolStaff, "curriculum")).toBe(true)
    expect(canViewPage(schoolStaff, "headcount")).toBe(true)
    expect(canViewPage(schoolStaff, "chapters")).toBe(false)
  })

  it("HQ_ADMIN과 CHAPTER_ADMIN은 설정 페이지를 모두 볼 수 있다", () => {
    expect(canViewPage(hqAdmin, "generations")).toBe(true)
    expect(canViewPage(hqAdmin, "chapters")).toBe(true)
    expect(canViewPage(chapterAdmin, "chapters")).toBe(true)
  })

  it("역할이 없으면 어떤 페이지도 볼 수 없다", () => {
    expect(canViewPage(nobody, "curriculum")).toBe(false)
    expect(canViewPage(nobody, "headcount")).toBe(false)
  })
})
