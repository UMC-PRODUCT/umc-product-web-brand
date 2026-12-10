import { describe, expect, it, vi } from "vitest"

import { type MyInfo } from "@/api/member.types"

import { checkAdminAccess } from "./admin-access"

const baseInfo: MyInfo = {
  id: "1",
  name: "테스트",
  nickname: null,
  schoolId: "10",
  schoolName: null,
  profileImageLink: null,
  isSuperAdmin: false,
  currentGisuMemberInfo: null,
  challengerRoles: [],
}

describe("checkAdminAccess", () => {
  it("저장된 토큰이 없으면 내 정보를 부르지 않고 로그인으로 보낸다", async () => {
    const loadMyInfo = vi.fn()

    const access = await checkAdminAccess({
      hasStoredToken: () => false,
      loadMyInfo,
    })

    expect(access).toEqual({ status: "signed-out" })
    expect(loadMyInfo).not.toHaveBeenCalled()
  })

  it("리크루팅 역할이 없으면 막는다", async () => {
    const access = await checkAdminAccess({
      hasStoredToken: () => true,
      loadMyInfo: async () => baseInfo,
    })

    expect(access).toEqual({ status: "forbidden" })
  })

  it("역할이 있으면 Viewer와 함께 들여보낸다", async () => {
    const access = await checkAdminAccess({
      hasStoredToken: () => true,
      loadMyInfo: async () => ({
        ...baseInfo,
        challengerRoles: [
          {
            id: "301",
            roleType: "SCHOOL_PRESIDENT",
            organizationType: "SCHOOL",
            organizationId: "10",
            gisuId: "6",
          },
        ],
      }),
    })

    expect(access).toEqual({
      status: "allowed",
      viewer: { assignments: [{ role: "SCHOOL_ADMIN", schoolId: "10" }] },
    })
  })

  it("내 정보 요청이 실패하면 오류를 그대로 던진다", async () => {
    const error = new Error("network")

    await expect(
      checkAdminAccess({
        hasStoredToken: () => true,
        loadMyInfo: async () => Promise.reject(error),
      }),
    ).rejects.toBe(error)
  })
})
