import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const GENERATION_ID = "11"

// mock 목록은 모듈 안에 있으므로 테스트마다 새로 불러온다
async function loadApis() {
  vi.resetModules()
  const [chapterModule, schoolModule] = await Promise.all([
    import("./chapter.api"),
    import("./school.api"),
  ])
  return { ...chapterModule, ...schoolModule }
}

describe("chapterApi", () => {
  let apis: Awaited<ReturnType<typeof loadApis>>

  // 학교 API는 VITE_API_MOCK=true일 때만 mock 목록을 돌려준다
  beforeEach(async () => {
    vi.stubEnv("VITE_API_MOCK", "true")
    apis = await loadApis()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("초기 지부 목록은 학교 mock의 지부 5개를 순서대로 반환한다", async () => {
    const chapters = await apis.chapterApi.list(GENERATION_ID)

    expect(chapters.map((chapter) => chapter.chapterName)).toEqual([
      "수달",
      "아홀로틀",
      "캥거루",
      "쿼카",
      "티라노",
    ])
    expect(chapters[0]?.schoolIds).toHaveLength(8)
    expect(
      chapters.reduce((sum, chapter) => sum + chapter.schoolIds.length, 0),
    ).toBe(38)
  })

  it("저장하면 새 지부에 id를 부여하고 전체 지부 목록을 교체한다", async () => {
    const saved = await apis.chapterApi.save(GENERATION_ID, [
      { chapterId: "1", chapterName: "  수달  ", schoolIds: ["101", "102"] },
      { chapterId: null, chapterName: "신규 지부", schoolIds: ["103"] },
    ])

    expect(saved).toEqual([
      { chapterId: "1", chapterName: "수달", schoolIds: ["101", "102"] },
      {
        chapterId: "created-chapter-1",
        chapterName: "신규 지부",
        schoolIds: ["103"],
      },
    ])

    expect(await apis.chapterApi.list(GENERATION_ID)).toEqual(saved)
  })

  it("저장하면 학교 mock의 지부 정보도 함께 갱신되고 미배정 학교는 null이 된다", async () => {
    await apis.chapterApi.save(GENERATION_ID, [
      { chapterId: "1", chapterName: "수달 개명", schoolIds: ["101"] },
      { chapterId: null, chapterName: "새 지부", schoolIds: ["201"] },
    ])

    const schools = await apis.schoolApi.list(GENERATION_ID, null)
    expect(schools.find((school) => school.schoolId === "101")).toMatchObject({
      chapterId: "1",
      chapterName: "수달 개명",
    })
    expect(schools.find((school) => school.schoolId === "201")).toMatchObject({
      chapterId: "created-chapter-1",
      chapterName: "새 지부",
    })
    // 어느 지부에도 속하지 않게 된 학교는 지부 정보가 비워진다
    expect(schools.find((school) => school.schoolId === "102")).toMatchObject({
      chapterId: null,
      chapterName: null,
    })
  })

  it("앞뒤 공백을 제거했을 때 같은 이름이 둘 이상이면 중복 오류를 던지고 기존 데이터를 유지한다", async () => {
    const before = await apis.chapterApi.list(GENERATION_ID)

    await expect(
      apis.chapterApi.save(GENERATION_ID, [
        { chapterId: "1", chapterName: "수달", schoolIds: ["101"] },
        { chapterId: null, chapterName: "  수달  ", schoolIds: ["102"] },
      ]),
    ).rejects.toThrow(apis.ChapterNameDuplicateError)

    expect(await apis.chapterApi.list(GENERATION_ID)).toEqual(before)
  })
})
