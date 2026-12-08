import { beforeEach, describe, expect, it, vi } from "vitest"

import { type GenerationInput } from "./generation.types"

// mock 목록은 모듈 안에 있으므로 테스트마다 새로 불러온다
async function loadApi() {
  vi.resetModules()
  return import("./generation.api")
}

const period = {
  startDate: "2027-03-01",
  startTime: "00:00",
  endDate: "2027-08-31",
  endTime: "23:59",
}
const input = (generation: string): GenerationInput => ({
  generation,
  ...period,
})

describe("generationApi", () => {
  let api: Awaited<ReturnType<typeof loadApi>>

  beforeEach(async () => {
    api = await loadApi()
  })

  it("새 기수에는 기수 번호와 상관없는 id를 준다", async () => {
    const { generationApi } = api
    // 11기를 12기로 바꾼 뒤 11기를 다시 만들어도 id가 겹치지 않는다
    await generationApi.update("11", input("12"))
    const created = await generationApi.create(input("11"))

    const list = await generationApi.list()
    const ids = list.map((item) => item.id)
    expect(created.id).not.toBe("11")
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("수정할 때 다른 기수와 번호가 겹치면 거절한다", async () => {
    const { generationApi, GenerationUpdateError } = api

    await expect(generationApi.update("11", input("10"))).rejects.toThrow(
      GenerationUpdateError,
    )
    const list = await generationApi.list()
    expect(list.filter((item) => item.generation === "10")).toHaveLength(1)
  })

  it("번호를 그대로 두고 활동 기간만 바꾸는 수정은 저장한다", async () => {
    const { generationApi } = api

    await generationApi.update("11", input("11"))

    const list = await generationApi.list()
    expect(list.find((item) => item.id === "11")).toMatchObject(input("11"))
  })

  it("목록에 없는 기수를 수정하면 실패로 돌려준다", async () => {
    const { generationApi, GenerationUpdateError } = api

    await expect(generationApi.update("999", input("30"))).rejects.toThrow(
      GenerationUpdateError,
    )
    const list = await generationApi.list()
    expect(list.some((item) => item.generation === "30")).toBe(false)
  })
})
