import { skipToken } from "@tanstack/react-query"
import { describe, expect, it } from "vitest"

import {
  generationKeys,
  generationListQuery,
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
    roleType: roleTypes[organizationType],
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
