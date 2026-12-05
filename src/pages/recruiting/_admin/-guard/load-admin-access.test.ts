import { QueryClient } from "@tanstack/react-query"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { type MyInfo } from "@/api/member.types"

import { loadAdminAccess } from "./load-admin-access"

const getMe = vi.hoisted(() => vi.fn<() => Promise<MyInfo>>())

vi.mock("@/api/member.api", () => ({ memberApi: { getMe } }))
vi.mock("@/auth/sso-client", () => ({ hasStoredSsoToken: () => true }))

const STALE_TIME_MS = 30_000

function myInfo(isSuperAdmin: boolean): MyInfo {
  return {
    id: "1",
    name: "테스트",
    nickname: null,
    schoolId: null,
    schoolName: null,
    profileImageLink: null,
    isSuperAdmin,
    currentGisuMemberInfo: null,
    challengerRoles: [],
  }
}

describe("loadAdminAccess", () => {
  let queryClient: QueryClient

  beforeEach(() => {
    vi.useFakeTimers()
    getMe.mockReset()
    // src/App.tsx와 같은 staleTime
    queryClient = new QueryClient({
      defaultOptions: { queries: { staleTime: STALE_TIME_MS, retry: false } },
    })
  })

  afterEach(() => {
    queryClient.clear()
    vi.useRealTimers()
  })

  it("staleTime 안에서는 내 정보를 다시 요청하지 않는다", async () => {
    getMe.mockResolvedValue(myInfo(true))

    await loadAdminAccess(queryClient)
    vi.advanceTimersByTime(STALE_TIME_MS - 1_000)
    await loadAdminAccess(queryClient)

    expect(getMe).toHaveBeenCalledTimes(1)
  })

  it("staleTime이 지나면 다시 받아 바뀐 역할로 판단한다", async () => {
    getMe.mockResolvedValueOnce(myInfo(false))
    getMe.mockResolvedValueOnce(myInfo(true))

    expect(await loadAdminAccess(queryClient)).toEqual({ status: "forbidden" })
    vi.advanceTimersByTime(STALE_TIME_MS + 1_000)

    expect(await loadAdminAccess(queryClient)).toEqual({
      status: "allowed",
      viewer: { assignments: [{ role: "SUPER_ADMIN" }] },
    })
    expect(getMe).toHaveBeenCalledTimes(2)
  })

  it("다시 받기가 실패하면 오래된 캐시 대신 오류를 던진다", async () => {
    getMe.mockResolvedValueOnce(myInfo(true))
    getMe.mockRejectedValueOnce(new Error("network"))

    await loadAdminAccess(queryClient)
    vi.advanceTimersByTime(STALE_TIME_MS + 1_000)

    await expect(loadAdminAccess(queryClient)).rejects.toThrow("network")
  })
})
