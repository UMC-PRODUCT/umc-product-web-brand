import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  ChapterAssignmentsConflictError,
  ChapterNameDuplicateError,
  chapterApi,
} from "./chapter.api"
import { resetMockChapterAssignments } from "./chapter.mock"
import { type ChapterAssignmentsV2Response } from "./chapter.types"
import { api } from "./client"
import { schoolApi } from "./school.api"

vi.mock("./client", () => ({
  api: { get: vi.fn(), put: vi.fn() },
}))

const GISU_ID = "6"
const ROLE_ID = "157"
const PATH = "/recruiting/admin/gisus/6/chapter-assignments"

// 실제 직렬화 형태: 숫자(ID)는 모두 문자열로 온다
const serverResponse: ChapterAssignmentsV2Response = {
  revision: "0f3c5e1a9b7d2c4e6f8a0b1c2d3e4f5a",
  chapters: [
    {
      chapterId: "12",
      chapterName: "수달",
      schools: [
        { schoolId: "3", schoolName: "숙명여자대학교" },
        { schoolId: "8", schoolName: "중앙대학교" },
      ],
    },
    { chapterId: "15", chapterName: "티라노", schools: [] },
  ],
  unassignedSchools: [{ schoolId: "21", schoolName: "가천대학교" }],
}

const serverError = (status: number, code: string, message: string) =>
  Object.assign(new Error(message), {
    isAxiosError: true,
    response: { status, data: { success: false, code, message } },
  })

describe("chapterApi (서버 요청)", () => {
  // 실행 환경의 VITE_API_MOCK과 관계없이 서버 요청 분기를 검사한다
  beforeEach(() => {
    vi.stubEnv("VITE_API_MOCK", "false")
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it("조회는 직책 ID를 붙여 요청하고 지부별 학교와 배정 대기 학교를 한 학교 목록으로 합친다", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { result: serverResponse } })

    const result = await chapterApi.list(GISU_ID, ROLE_ID)

    expect(api.get).toHaveBeenCalledWith(PATH, {
      params: { challengerRoleId: ROLE_ID },
    })
    expect(result).toEqual({
      revision: serverResponse.revision,
      chapters: [
        { chapterId: "12", chapterName: "수달", schoolIds: ["3", "8"] },
        { chapterId: "15", chapterName: "티라노", schoolIds: [] },
      ],
      schools: [
        { schoolId: "21", schoolName: "가천대학교" },
        { schoolId: "3", schoolName: "숙명여자대학교" },
        { schoolId: "8", schoolName: "중앙대학교" },
      ],
    })
  })

  it("슈퍼 관리자(직책 null)는 challengerRoleId 없이 조회한다", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { result: serverResponse } })

    await chapterApi.list(GISU_ID, null)

    expect(api.get).toHaveBeenCalledWith(PATH, {})
  })

  it("저장은 기존 지부를 chapterId로, 새 지부를 temporaryKey로 보내고 ID는 숫자로 보낸다", async () => {
    vi.mocked(api.put).mockResolvedValue({ data: { result: serverResponse } })

    const saved = await chapterApi.save(GISU_ID, ROLE_ID, {
      revision: "rev-1",
      chapters: [
        {
          key: "12",
          chapterId: "12",
          chapterName: " 수달 ",
          schoolIds: ["3", "8"],
        },
        {
          key: "draft-chapter-1",
          chapterId: null,
          chapterName: "티라노",
          schoolIds: ["21"],
        },
      ],
      deletedChapterIds: ["13"],
    })

    expect(api.put).toHaveBeenCalledWith(
      PATH,
      {
        revision: "rev-1",
        chapters: [
          { chapterId: 12, name: "수달", schoolIds: [3, 8] },
          { temporaryKey: "draft-chapter-1", name: "티라노", schoolIds: [21] },
        ],
        deletedChapterIds: [13],
      },
      { params: { challengerRoleId: ROLE_ID } },
    )
    expect(saved.revision).toBe(serverResponse.revision)
  })

  it.each([
    [
      serverError(
        409,
        "ORGANIZATION-0103",
        "지부 배정이 변경됐어요. 다시 조회한 뒤 저장해주세요.",
      ),
      ChapterAssignmentsConflictError,
    ],
    [
      serverError(
        409,
        "ORGANIZATION-0030",
        "해당 기수에 같은 이름의 지부가 이미 있어요. 다른 이름을 입력해주세요.",
      ),
      ChapterNameDuplicateError,
    ],
  ])(
    "저장 오류 코드를 오류 클래스로 바꾼다 (%#)",
    async (error, ErrorClass) => {
      vi.mocked(api.put).mockRejectedValue(error)

      await expect(
        chapterApi.save(GISU_ID, null, {
          revision: "rev-1",
          chapters: [],
          deletedChapterIds: [],
        }),
      ).rejects.toBeInstanceOf(ErrorClass)
    },
  )

  it("그 밖의 오류(배정 형태 오류, 권한)는 그대로 던진다", async () => {
    const forbidden = serverError(403, "AUTHORIZATION-0001", "권한이 없어요.")
    vi.mocked(api.put).mockRejectedValue(forbidden)

    await expect(
      chapterApi.save(GISU_ID, ROLE_ID, {
        revision: "rev-1",
        chapters: [],
        deletedChapterIds: [],
      }),
    ).rejects.toBe(forbidden)
  })
})

describe("chapterApi (VITE_API_MOCK)", () => {
  beforeEach(() => {
    vi.stubEnv("VITE_API_MOCK", "true")
  })

  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
    resetMockChapterAssignments()
  })

  it("요청을 보내지 않고 학교 mock의 지부 배정을 돌려준다", async () => {
    const result = await chapterApi.list(GISU_ID, null)

    expect(api.get).not.toHaveBeenCalled()
    expect(result.chapters.map((chapter) => chapter.chapterName)).toEqual([
      "수달",
      "아홀로틀",
      "캥거루",
      "쿼카",
      "티라노",
    ])
    expect(result.schools).toHaveLength(38)
  })

  it("저장하면 새 지부가 생기고 학교 목록 mock의 지부명도 바뀐다", async () => {
    const before = await chapterApi.list(GISU_ID, null)
    const [first, ...rest] = before.chapters
    if (!first) throw new Error("mock 지부가 없어요")

    const saved = await chapterApi.save(GISU_ID, null, {
      revision: before.revision,
      chapters: [
        {
          key: first.chapterId,
          chapterId: first.chapterId,
          chapterName: "수달",
          schoolIds: first.schoolIds.slice(1),
        },
        ...rest.map((chapter) => ({ ...chapter, key: chapter.chapterId })),
        {
          key: "draft-chapter-1",
          chapterId: null,
          chapterName: "새 지부",
          schoolIds: first.schoolIds.slice(0, 1),
        },
      ],
      deletedChapterIds: [],
    })

    expect(api.put).not.toHaveBeenCalled()
    expect(saved.revision).not.toBe(before.revision)
    const created = saved.chapters.find(
      (chapter) => chapter.chapterName === "새 지부",
    )
    expect(created?.schoolIds).toEqual(first.schoolIds.slice(0, 1))
    const schools = await schoolApi.list(GISU_ID, null)
    expect(
      schools.find((school) => school.schoolId === first.schoolIds[0])
        ?.chapterName,
    ).toBe("새 지부")
  })

  it("오래된 편집 버전과 중복 지부명은 서버처럼 거절한다", async () => {
    const before = await chapterApi.list(GISU_ID, null)
    const chapters = before.chapters.map((chapter) => ({
      ...chapter,
      key: chapter.chapterId,
    }))

    await expect(
      chapterApi.save(GISU_ID, null, {
        revision: "stale",
        chapters,
        deletedChapterIds: [],
      }),
    ).rejects.toBeInstanceOf(ChapterAssignmentsConflictError)

    await expect(
      chapterApi.save(GISU_ID, null, {
        revision: before.revision,
        chapters: [
          ...chapters,
          {
            key: "draft-chapter-1",
            chapterId: null,
            chapterName: "수달",
            schoolIds: [],
          },
        ],
        deletedChapterIds: [],
      }),
    ).rejects.toBeInstanceOf(ChapterNameDuplicateError)
  })
})
