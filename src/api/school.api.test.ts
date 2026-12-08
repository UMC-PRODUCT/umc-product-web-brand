import { beforeEach, describe, expect, it, vi } from "vitest"

import { type SchoolInput } from "./school.types"

// mock 목록은 모듈 안에 있으므로 테스트마다 새로 불러온다
async function loadApi() {
  vi.resetModules()
  return import("./school.api")
}

const GENERATION_ID = "11"

const schoolInput = (
  schoolName: string,
  overrides: Partial<SchoolInput> = {},
): SchoolInput => ({
  schoolName,
  shortName: schoolName.replace("대학교", "대"),
  logoUrl: "https://example.com/logo.png",
  instagramUrl: "https://instagram.com/umc",
  youtubeUrl: "",
  kakaoUrl: "",
  memo: "신규 참여 학교",
  ...overrides,
})

describe("schoolApi", () => {
  let api: Awaited<ReturnType<typeof loadApi>>

  beforeEach(async () => {
    api = await loadApi()
  })

  it("새 학교를 등록하면 지부 미배정·인원 0명으로 목록에 나타난다", async () => {
    const { schoolApi } = api
    const input = schoolInput("고려대학교")

    const created = await schoolApi.create(GENERATION_ID, input)

    expect(created).toMatchObject({
      ...input,
      chapterId: null,
      chapterName: null,
      memberCount: 0,
    })

    const list = await schoolApi.list(GENERATION_ID)
    expect(list.find((school) => school.schoolId === created.schoolId)).toEqual(
      {
        schoolId: created.schoolId,
        schoolName: "고려대학교",
        chapterId: null,
        chapterName: null,
        memberCount: 0,
        logoUrl: input.logoUrl,
      },
    )

    const detail = await schoolApi.detail(GENERATION_ID, created.schoolId)
    expect(detail).toEqual(created)
  })

  it("이미 등록된 학교 이름이면 앞뒤 공백과 상관없이 등록을 거절한다", async () => {
    const { schoolApi, SchoolCreateError } = api

    await expect(
      schoolApi.create(GENERATION_ID, schoolInput("  중앙대학교  ")),
    ).rejects.toThrow(SchoolCreateError)
  })

  it("수정할 때 다른 학교와 이름이 겹치면 거절한다", async () => {
    const { schoolApi, SchoolUpdateError } = api

    await expect(
      schoolApi.update(GENERATION_ID, "101", schoolInput("중앙대학교")),
    ).rejects.toThrow(SchoolUpdateError)

    const detail = await schoolApi.detail(GENERATION_ID, "101")
    expect(detail.schoolName).toBe("숙명여자대학교")
  })

  it("자기 이름을 그대로 두고 나머지 정보를 수정하면 지부와 인원을 유지한 채 저장한다", async () => {
    const { schoolApi } = api
    const before = await schoolApi.detail(GENERATION_ID, "101")
    const next = schoolInput("숙명여자대학교", {
      shortName: "숙대",
      memo: "회장 연락처 갱신",
    })

    const updated = await schoolApi.update(GENERATION_ID, "101", next)

    expect(updated).toEqual({
      ...next,
      schoolId: before.schoolId,
      chapterId: before.chapterId,
      chapterName: before.chapterName,
      memberCount: before.memberCount,
    })
  })

  it("없는 학교를 수정하면 거절한다", async () => {
    const { schoolApi, SchoolUpdateError } = api

    await expect(
      schoolApi.update(
        GENERATION_ID,
        "missing-id",
        schoolInput("테스트대학교"),
      ),
    ).rejects.toThrow(SchoolUpdateError)
  })

  it("삭제한 학교를 되돌리면 목록과 상세에 다시 나타난다", async () => {
    const { schoolApi, SchoolNotFoundError } = api
    const before = await schoolApi.detail(GENERATION_ID, "101")

    await schoolApi.remove(GENERATION_ID, "101")
    expect(
      (await schoolApi.list(GENERATION_ID)).some(
        (school) => school.schoolId === "101",
      ),
    ).toBe(false)
    await expect(schoolApi.detail(GENERATION_ID, "101")).rejects.toThrow(
      SchoolNotFoundError,
    )

    await schoolApi.restore(GENERATION_ID, "101")
    const restored = await schoolApi.detail(GENERATION_ID, "101")
    expect(restored).toEqual(before)
  })

  it("없는 학교의 상세를 조회하면 거절한다", async () => {
    const { schoolApi, SchoolNotFoundError } = api

    await expect(schoolApi.detail(GENERATION_ID, "missing-id")).rejects.toThrow(
      SchoolNotFoundError,
    )
  })
})
