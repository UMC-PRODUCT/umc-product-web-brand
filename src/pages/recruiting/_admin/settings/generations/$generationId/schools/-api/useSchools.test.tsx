import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import { type ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { memberApi } from "@/api/member.api"
import { type MyInfo } from "@/api/member.types"
import { schoolApi } from "@/api/school.api"
import { type SchoolInput } from "@/api/school.types"

import { useSchoolActions, useSchoolList } from "./useSchools"

vi.mock("@/api/member.api", () => ({
  memberApi: { getMe: vi.fn() },
}))

vi.mock("@/api/school.api", () => ({
  schoolApi: {
    list: vi.fn(),
    detail: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}))

const GENERATION_ID = "11"

const myInfo: MyInfo = {
  id: "1",
  name: "운영진",
  nickname: null,
  schoolId: null,
  schoolName: null,
  profileImageLink: null,
  isSuperAdmin: false,
  currentGisuMemberInfo: null,
  challengerRoles: [
    {
      id: "157",
      roleType: "CENTRAL_PRESIDENT",
      organizationType: "CENTRAL",
      organizationId: "1",
      gisuId: GENERATION_ID,
    },
  ],
}

function wrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
}

describe("useSchoolList", () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it("내 정보를 받기 전에는 학교 목록을 요청하지 않고 대기 상태다", () => {
    vi.mocked(memberApi.getMe).mockReturnValue(new Promise(() => {}))

    const { result } = renderHook(() => useSchoolList(GENERATION_ID), {
      wrapper: wrapper(),
    })

    expect(result.current).toEqual({
      data: undefined,
      isPending: true,
      isError: false,
    })
    expect(schoolApi.list).not.toHaveBeenCalled()
  })

  it("내 정보에서 고른 직책 ID로 목록을 요청한다", async () => {
    vi.mocked(memberApi.getMe).mockResolvedValue(myInfo)
    vi.mocked(schoolApi.list).mockResolvedValue([])

    const { result } = renderHook(() => useSchoolList(GENERATION_ID), {
      wrapper: wrapper(),
    })

    await waitFor(() => expect(result.current.isPending).toBe(false))
    expect(result.current.data).toEqual([])
    expect(schoolApi.list).toHaveBeenCalledWith(GENERATION_ID, "157")
  })

  it("내 정보 조회가 실패하면 오류 상태다", async () => {
    vi.mocked(memberApi.getMe).mockRejectedValue(new Error("실패"))

    const { result } = renderHook(() => useSchoolList(GENERATION_ID), {
      wrapper: wrapper(),
    })

    await waitFor(() => expect(result.current.isError).toBe(true))
    expect(result.current.isPending).toBe(false)
    expect(schoolApi.list).not.toHaveBeenCalled()
  })
})

describe("useSchoolActions", () => {
  it("슈퍼 관리자는 직책 ID 없이(null) 등록·수정·삭제를 요청한다", async () => {
    vi.mocked(memberApi.getMe).mockResolvedValue({
      ...myInfo,
      isSuperAdmin: true,
    })
    const input = { schoolName: "가천대학교" } as SchoolInput

    const { result } = renderHook(() => useSchoolActions(GENERATION_ID), {
      wrapper: wrapper(),
    })
    await result.current.create(input)
    await result.current.update("301", input, "rev-1")
    await result.current.remove("301", "rev-1")

    expect(schoolApi.create).toHaveBeenCalledWith(GENERATION_ID, null, input)
    expect(schoolApi.update).toHaveBeenCalledWith(
      GENERATION_ID,
      null,
      "301",
      input,
      "rev-1",
    )
    expect(schoolApi.remove).toHaveBeenCalledWith(
      GENERATION_ID,
      null,
      "301",
      "rev-1",
    )
  })
})
