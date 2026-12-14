import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { type MyInfo } from "./member.types"

// mock 목록은 모듈 안에 있으므로 테스트마다 새로 불러온다
async function loadModules() {
  vi.resetModules()
  const [{ syncViewerSchoolsIntoMock }, { schoolApi }, { chapterApi }] =
    await Promise.all([
      import("./viewerSchool.mock"),
      import("./school.api"),
      import("./chapter.api"),
    ])
  return { syncViewerSchoolsIntoMock, schoolApi, chapterApi }
}

const GENERATION_ID = "11"

const myInfo = (overrides: Partial<MyInfo> = {}): MyInfo => ({
  id: "1",
  name: "운영진",
  nickname: null,
  schoolId: null,
  schoolName: null,
  profileImageLink: null,
  isSuperAdmin: false,
  currentGisuMemberInfo: null,
  challengerRoles: [],
  ...overrides,
})

describe("syncViewerSchoolsIntoMock", () => {
  let modules: Awaited<ReturnType<typeof loadModules>>

  // 학교 API는 VITE_API_MOCK=true일 때만 mock 목록을 돌려준다
  beforeEach(async () => {
    vi.stubEnv("VITE_API_MOCK", "true")
    modules = await loadModules()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("같은 이름의 mock 학교를 서버 학교 ID로 바꾸고 지부 배정도 따라 바꾼다", async () => {
    const { syncViewerSchoolsIntoMock, schoolApi, chapterApi } = modules
    syncViewerSchoolsIntoMock(
      myInfo({
        schoolId: "7",
        schoolName: "숙명여자대학교",
        challengerRoles: [
          {
            id: "301",
            roleType: "SCHOOL_PRESIDENT",
            organizationType: "SCHOOL",
            organizationId: "7",
            gisuId: GENERATION_ID,
          },
        ],
      }),
    )

    const detail = await schoolApi.detail(GENERATION_ID, null, "7")
    expect(detail.schoolName).toBe("숙명여자대학교")
    await expect(schoolApi.detail(GENERATION_ID, null, "101")).rejects.toThrow()

    const chapters = await chapterApi.list(GENERATION_ID)
    const schoolIds = chapters.flatMap((chapter) => chapter.schoolIds)
    expect(schoolIds).toContain("7")
    expect(schoolIds).not.toContain("101")
  })

  it("mock에 없는 학교는 지부 없이 새로 넣는다", async () => {
    const { syncViewerSchoolsIntoMock, schoolApi } = modules
    const before = await schoolApi.list(GENERATION_ID, null)
    syncViewerSchoolsIntoMock(
      myInfo({
        challengerRoles: [
          {
            id: "302",
            roleType: "SCHOOL_ETC_ADMIN",
            organizationType: "SCHOOL",
            organizationId: "900",
            gisuId: GENERATION_ID,
          },
        ],
      }),
    )

    const after = await schoolApi.list(GENERATION_ID, null)
    expect(after).toHaveLength(before.length + 1)
    expect(await schoolApi.detail(GENERATION_ID, null, "900")).toMatchObject({
      schoolName: "소속 학교",
      chapterId: null,
    })
  })

  it("이미 mock에 있는 학교 ID와 학교가 아닌 조직은 건드리지 않는다", async () => {
    const { syncViewerSchoolsIntoMock, schoolApi } = modules
    const before = await schoolApi.list(GENERATION_ID, null)
    syncViewerSchoolsIntoMock(
      myInfo({
        schoolId: "101",
        schoolName: "다른 이름",
        challengerRoles: [
          {
            id: "201",
            roleType: "CHAPTER_PRESIDENT",
            organizationType: "CHAPTER",
            organizationId: "3",
            gisuId: GENERATION_ID,
          },
        ],
      }),
    )

    expect(await schoolApi.list(GENERATION_ID, null)).toEqual(before)
  })
})
