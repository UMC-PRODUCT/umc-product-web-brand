import { skipToken } from "@tanstack/react-query"
import { describe, expect, it } from "vitest"

import {
  generationCreationEligibilityQuery,
  generationDetailQuery,
  generationKeys,
  generationListQuery,
  selectGenerationDetailRoleId,
  selectGenerationListRoleId,
} from "./generation.queries"
import { type ChallengerRole, type MyInfo } from "./member.types"

function myInfo(overrides: Partial<MyInfo> = {}): MyInfo {
  return {
    id: "1",
    name: "테스트",
    nickname: null,
    schoolId: "10",
    schoolName: null,
    profileImageLink: null,
    isSuperAdmin: false,
    currentGisuMemberInfo: {
      gisuId: "11",
      generation: "11",
      isAdmin: true,
      roleTypes: ["CENTRAL_PRESIDENT"],
    },
    challengerRoles: [],
    ...overrides,
  }
}

function role(
  id: string,
  organizationType: ChallengerRole["organizationType"],
  gisuId = "11",
  roleType?: ChallengerRole["roleType"],
): ChallengerRole {
  const roleTypes: Record<
    ChallengerRole["organizationType"],
    ChallengerRole["roleType"]
  > = {
    CENTRAL: "CENTRAL_PRESIDENT",
    CHAPTER: "CHAPTER_PRESIDENT",
    SCHOOL: "SCHOOL_PRESIDENT",
  }
  return {
    id,
    roleType: roleType ?? roleTypes[organizationType],
    organizationType,
    organizationId: "7",
    gisuId,
  }
}

describe("selectGenerationListRoleId", () => {
  it("활성 기수의 직책 중 가장 넓은 역할 ID를 고른다", () => {
    const info = myInfo({
      challengerRoles: [
        role("301", "SCHOOL", "11"),
        role("101", "CENTRAL", "11"),
        role("201", "CHAPTER", "10"),
      ],
    })

    expect(selectGenerationListRoleId(info)).toBe("101")
  })

  it("활성 기수 정보가 없으면 슈퍼 관리자든 일반 계정이든 null을 돌려준다", () => {
    const regular = myInfo({
      currentGisuMemberInfo: null,
      challengerRoles: [role("101", "CENTRAL", "11")],
    })
    const superAdmin = myInfo({
      isSuperAdmin: true,
      currentGisuMemberInfo: null,
      challengerRoles: [role("101", "CENTRAL", "11")],
    })

    expect(selectGenerationListRoleId(regular)).toBeNull()
    expect(selectGenerationListRoleId(superAdmin)).toBeNull()
  })

  it("슈퍼 관리자는 활성 기수 직책이 있어도 null을 돌려준다", () => {
    const info = myInfo({
      isSuperAdmin: true,
      challengerRoles: [role("101", "CENTRAL", "11")],
    })

    expect(selectGenerationListRoleId(info)).toBeNull()
  })
})

describe("generationListQuery", () => {
  it("직책 ID가 아직 없으면 skipToken으로 요청을 건너뛴다", () => {
    const options = generationListQuery(undefined)

    expect(options.queryFn).toBe(skipToken)
    expect(options.queryKey).toEqual(generationKeys.list(undefined))
  })

  it("직책 ID가 문자열이거나 null이면 쿼리 키에 포함하고 요청 함수를 둔다", () => {
    expect(generationListQuery("101").queryKey).toEqual([
      "generation",
      "list",
      "101",
    ])
    expect(generationListQuery("101").queryFn).not.toBe(skipToken)
    expect(generationListQuery(null).queryKey).toEqual([
      "generation",
      "list",
      null,
    ])
    expect(generationListQuery(null).queryFn).not.toBe(skipToken)
  })
})

describe("selectGenerationDetailRoleId", () => {
  it("슈퍼 관리자는 직책이 있어도 null을 돌려준다", () => {
    const info = myInfo({
      isSuperAdmin: true,
      challengerRoles: [role("101", "CENTRAL", "11")],
    })

    expect(selectGenerationDetailRoleId(info, "11")).toBeNull()
  })

  it("대상 기수에 직책이 있으면 그 기수의 가장 넓은 직책을 먼저 쓴다", () => {
    const info = myInfo({
      challengerRoles: [
        role("101", "CENTRAL", "11"),
        role("302", "SCHOOL", "12"),
        role("202", "CHAPTER", "12"),
      ],
    })

    expect(selectGenerationDetailRoleId(info, "12")).toBe("202")
  })

  it("다른 기수에서는 총괄 직책을 부총괄보다 먼저 대신 쓴다", () => {
    const info = myInfo({
      challengerRoles: [
        role("102", "CENTRAL", "11", "CENTRAL_VICE_PRESIDENT"),
        role("101", "CENTRAL", "11", "CENTRAL_PRESIDENT"),
      ],
    })

    expect(selectGenerationDetailRoleId(info, "10")).toBe("101")
  })

  it("총괄이 없으면 부총괄 직책을 대신 쓴다", () => {
    const info = myInfo({
      challengerRoles: [
        role("103", "CENTRAL", "11", "CENTRAL_OPERATING_TEAM_MEMBER"),
        role("102", "CENTRAL", "11", "CENTRAL_VICE_PRESIDENT"),
      ],
    })

    expect(selectGenerationDetailRoleId(info, "10")).toBe("102")
  })

  it("일반 운영진이 직책 없는 다른 기수를 열면 null을 돌려준다", () => {
    const info = myInfo({
      challengerRoles: [
        role("103", "CENTRAL", "11", "CENTRAL_OPERATING_TEAM_MEMBER"),
        role("301", "SCHOOL", "11"),
      ],
    })

    expect(selectGenerationDetailRoleId(info, "10")).toBeNull()
  })
})

describe("generationDetailQuery", () => {
  it("직책 ID가 아직 없으면 skipToken으로 요청을 건너뛴다", () => {
    const options = generationDetailQuery("11", undefined)

    expect(options.queryFn).toBe(skipToken)
    expect(options.queryKey).toEqual(generationKeys.detail("11", undefined))
  })

  it("기수 ID와 직책 ID를 쿼리 키에 넣고 요청 함수를 둔다", () => {
    expect(generationDetailQuery("11", "101").queryKey).toEqual([
      "generation",
      "detail",
      "11",
      "101",
    ])
    expect(generationDetailQuery("11", "101").queryFn).not.toBe(skipToken)
    expect(generationDetailQuery("11", null).queryKey).toEqual([
      "generation",
      "detail",
      "11",
      null,
    ])
    expect(generationDetailQuery("11", null).queryFn).not.toBe(skipToken)
  })
})

describe("generationCreationEligibilityQuery", () => {
  it("직책 ID가 아직 없으면 skipToken으로 요청을 건너뛴다", () => {
    const options = generationCreationEligibilityQuery(undefined)

    expect(options.queryFn).toBe(skipToken)
    expect(options.queryKey).toEqual(
      generationKeys.creationEligibility(undefined),
    )
  })

  it("직책 ID가 문자열이거나 null이면 쿼리 키에 포함하고 요청 함수를 둔다", () => {
    expect(generationCreationEligibilityQuery("101").queryKey).toEqual([
      "generation",
      "creation-eligibility",
      "101",
    ])
    expect(generationCreationEligibilityQuery("101").queryFn).not.toBe(
      skipToken,
    )
    expect(generationCreationEligibilityQuery(null).queryKey).toEqual([
      "generation",
      "creation-eligibility",
      null,
    ])
    expect(generationCreationEligibilityQuery(null).queryFn).not.toBe(skipToken)
  })

  it("기수 전체를 무효화하면 함께 갱신되도록 기수 키 아래에 있다", () => {
    expect(generationKeys.creationEligibility("101").slice(0, 1)).toEqual(
      generationKeys.all,
    )
  })
})
