import { describe, expect, it } from "vitest"

import { selectChallengerRoleId } from "./challengerRole"
import { type ChallengerRole, type MyInfo } from "./member.types"

const GISU_ID = "6"
const OTHER_GISU_ID = "5"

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
  id: string,
  organizationType: ChallengerRole["organizationType"],
  gisuId = GISU_ID,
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

describe("selectChallengerRoleId", () => {
  it("화면 기수의 역할 id를 고른다", () => {
    const info = myInfo({ challengerRoles: [role("157", "CHAPTER")] })

    expect(selectChallengerRoleId(info, GISU_ID)).toBe("157")
  })

  it("겸직이면 중앙, 지부, 학교 순으로 넓은 역할을 고른다", () => {
    const info = myInfo({
      challengerRoles: [
        role("301", "SCHOOL"),
        role("201", "CHAPTER"),
        role("101", "CENTRAL"),
      ],
    })

    expect(selectChallengerRoleId(info, GISU_ID)).toBe("101")
    expect(
      selectChallengerRoleId(
        myInfo({
          challengerRoles: [role("301", "SCHOOL"), role("201", "CHAPTER")],
        }),
        GISU_ID,
      ),
    ).toBe("201")
  })

  it("다른 기수의 역할은 고르지 않는다", () => {
    const info = myInfo({
      challengerRoles: [
        role("101", "CENTRAL", OTHER_GISU_ID),
        role("301", "SCHOOL"),
      ],
    })

    expect(selectChallengerRoleId(info, GISU_ID)).toBe("301")
    expect(
      selectChallengerRoleId(
        myInfo({ challengerRoles: [role("101", "CENTRAL", OTHER_GISU_ID)] }),
        GISU_ID,
      ),
    ).toBeNull()
  })

  it("슈퍼 관리자는 역할이 있어도 역할 id를 보내지 않는다", () => {
    const info = myInfo({
      isSuperAdmin: true,
      challengerRoles: [role("301", "SCHOOL")],
    })

    expect(selectChallengerRoleId(info, GISU_ID)).toBeNull()
  })
})
