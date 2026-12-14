import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { renderHook, waitFor } from "@testing-library/react"
import { type ReactNode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"

import { chapterApi } from "@/api/chapter.api"
import { type ChapterAssignments } from "@/api/chapter.types"
import { memberApi } from "@/api/member.api"
import { type MyInfo } from "@/api/member.types"

import { schoolKeys } from "../../schools/-api/schools.queries"
import { chapterKeys } from "./chapters.queries"
import {
  useChapterAssignmentActions,
  useChapterAssignments,
} from "./useChapterAssignments"

vi.mock("@/api/member.api", () => ({
  memberApi: { getMe: vi.fn() },
}))

vi.mock("@/api/chapter.api", () => ({
  chapterApi: { list: vi.fn(), save: vi.fn() },
}))

const GENERATION_ID = "6"

// 지부장: 대상 기수의 지부 직책 ID로 조회한다 (서버는 지부장에게 조회만 허용)
const chapterPresident: MyInfo = {
  id: "1",
  name: "지부장",
  nickname: null,
  schoolId: "3",
  schoolName: "숙명여자대학교",
  profileImageLink: null,
  isSuperAdmin: false,
  currentGisuMemberInfo: null,
  challengerRoles: [
    {
      id: "201",
      roleType: "SCHOOL_PRESIDENT",
      organizationType: "SCHOOL",
      organizationId: "3",
      gisuId: GENERATION_ID,
    },
    {
      id: "202",
      roleType: "CHAPTER_PRESIDENT",
      organizationType: "CHAPTER",
      organizationId: "12",
      gisuId: GENERATION_ID,
    },
  ],
}

const assignments: ChapterAssignments = {
  revision: "rev-2",
  chapters: [{ chapterId: "12", chapterName: "수달", schoolIds: ["3"] }],
  schools: [{ schoolId: "3", schoolName: "숙명여자대학교" }],
}

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }
  return { client, wrapper: Wrapper }
}

describe("useChapterAssignments", () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  it("내 정보를 받은 뒤 지부 직책 ID로 조회한다", async () => {
    vi.mocked(memberApi.getMe).mockResolvedValue(chapterPresident)
    vi.mocked(chapterApi.list).mockResolvedValue(assignments)
    const { wrapper } = setup()

    const { result } = renderHook(() => useChapterAssignments(GENERATION_ID), {
      wrapper,
    })

    await waitFor(() => expect(result.current.data).toEqual(assignments))
    expect(chapterApi.list).toHaveBeenCalledWith(GENERATION_ID, "202")
  })

  it("저장하면 지부 캐시를 저장 결과로 바꾸고 학교 목록·상세 캐시를 무효화한다", async () => {
    vi.mocked(memberApi.getMe).mockResolvedValue({
      ...chapterPresident,
      isSuperAdmin: true,
    })
    vi.mocked(chapterApi.save).mockResolvedValue(assignments)
    const { client, wrapper } = setup()
    client.setQueryData(schoolKeys.list(GENERATION_ID), [])
    client.setQueryData(schoolKeys.detail(GENERATION_ID, "3"), {})

    const { result } = renderHook(
      () => useChapterAssignmentActions(GENERATION_ID),
      { wrapper },
    )
    const input = { revision: "rev-1", chapters: [], deletedChapterIds: [] }
    await expect(result.current.save(input)).resolves.toEqual(assignments)

    expect(chapterApi.save).toHaveBeenCalledWith(GENERATION_ID, null, input)
    expect(client.getQueryData(chapterKeys.list(GENERATION_ID))).toEqual(
      assignments,
    )
    expect(
      client.getQueryState(schoolKeys.list(GENERATION_ID))?.isInvalidated,
    ).toBe(true)
    expect(
      client.getQueryState(schoolKeys.detail(GENERATION_ID, "3"))
        ?.isInvalidated,
    ).toBe(true)
  })
})
