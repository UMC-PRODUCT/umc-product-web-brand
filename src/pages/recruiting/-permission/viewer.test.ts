import { describe, expect, it } from "vitest"

import { type ChallengerRole, type MyInfo } from "@/api/member.types"

import { canSwitchGeneration, isRecruitingAdmin, toViewer } from "./viewer"

function myInfo(overrides: Partial<MyInfo> = {}): MyInfo {
  return {
    id: "1",
    name: "테스트",
    nickname: null,
    schoolId: "10",
    schoolName: null,
    profileImageLink: null,
    isSuperAdmin: false,
    currentGisuMemberInfo: null,
    challengerRoles: [],
    ...overrides,
  }
}

function role(
  roleType: ChallengerRole["roleType"],
  organizationType: ChallengerRole["organizationType"],
  organizationId = "7",
): ChallengerRole {
  return { id: "1", roleType, organizationType, organizationId, gisuId: "6" }
}

describe("toViewer", () => {
  it("직책이 없으면 역할도 없다", () => {
    const viewer = toViewer(myInfo())

    expect(viewer.assignments).toEqual([])
    expect(isRecruitingAdmin(viewer)).toBe(false)
  })

  it("isSuperAdmin이면 직책이 없어도 SUPER_ADMIN이다", () => {
    const viewer = toViewer(myInfo({ isSuperAdmin: true }))

    expect(viewer.assignments).toEqual([{ role: "SUPER_ADMIN" }])
    expect(isRecruitingAdmin(viewer)).toBe(true)
  })

  it.each([
    ["CENTRAL_PRESIDENT", "CENTRAL", { role: "HQ_LEAD" }],
    ["CENTRAL_VICE_PRESIDENT", "CENTRAL", { role: "HQ_LEAD" }],
    ["CENTRAL_OPERATING_TEAM_MEMBER", "CENTRAL", { role: "HQ_ADMIN" }],
    ["CENTRAL_EDUCATION_TEAM_MEMBER", "CENTRAL", { role: "HQ_ADMIN" }],
    [
      "CHAPTER_PRESIDENT",
      "CHAPTER",
      { role: "CHAPTER_ADMIN", chapterId: "7", schoolId: "10" },
    ],
    ["SCHOOL_PRESIDENT", "SCHOOL", { role: "SCHOOL_ADMIN", schoolId: "7" }],
    [
      "SCHOOL_VICE_PRESIDENT",
      "SCHOOL",
      { role: "SCHOOL_ADMIN", schoolId: "7" },
    ],
    ["SCHOOL_ETC_ADMIN", "SCHOOL", { role: "SCHOOL_STAFF", schoolId: "7" }],
  ] as const)("%s → %o", (roleType, organizationType, expected) => {
    const viewer = toViewer(
      myInfo({ challengerRoles: [role(roleType, organizationType)] }),
    )

    expect(viewer.assignments).toEqual([expected])
  })

  it("소속 학교가 없으면 지부장 역할에 학교를 붙이지 않는다", () => {
    const viewer = toViewer(
      myInfo({
        schoolId: null,
        challengerRoles: [role("CHAPTER_PRESIDENT", "CHAPTER", "3")],
      }),
    )

    expect(viewer.assignments[0]).toStrictEqual({
      role: "CHAPTER_ADMIN",
      chapterId: "3",
    })
  })

  it("교내 파트장은 역할이 정해질 때까지 권한을 주지 않는다", () => {
    const viewer = toViewer(
      myInfo({ challengerRoles: [role("SCHOOL_PART_LEADER", "SCHOOL")] }),
    )

    expect(isRecruitingAdmin(viewer)).toBe(false)
  })

  it("조직 종류가 직책과 맞지 않으면 버린다", () => {
    const viewer = toViewer(
      myInfo({ challengerRoles: [role("CHAPTER_PRESIDENT", "SCHOOL")] }),
    )

    expect(viewer.assignments).toEqual([])
  })

  it("직책이 여러 개면 모두 담는다", () => {
    const viewer = toViewer(
      myInfo({
        isSuperAdmin: true,
        challengerRoles: [
          role("CHAPTER_PRESIDENT", "CHAPTER", "3"),
          role("SCHOOL_PRESIDENT", "SCHOOL", "10"),
        ],
      }),
    )

    expect(viewer.assignments).toEqual([
      { role: "SUPER_ADMIN" },
      { role: "CHAPTER_ADMIN", chapterId: "3", schoolId: "10" },
      { role: "SCHOOL_ADMIN", schoolId: "10" },
    ])
  })
})

describe("canSwitchGeneration", () => {
  it.each([
    ["SUPER_ADMIN", { role: "SUPER_ADMIN" }, true],
    ["HQ_LEAD", { role: "HQ_LEAD" }, true],
    ["HQ_ADMIN", { role: "HQ_ADMIN" }, false],
    ["CHAPTER_ADMIN", { role: "CHAPTER_ADMIN", chapterId: "1" }, false],
    ["SCHOOL_ADMIN", { role: "SCHOOL_ADMIN", schoolId: "1" }, false],
    ["SCHOOL_STAFF", { role: "SCHOOL_STAFF", schoolId: "1" }, false],
  ] as const)("%s → %s", (_, assignment, expected) => {
    expect(canSwitchGeneration({ assignments: [assignment] })).toBe(expected)
  })
})
