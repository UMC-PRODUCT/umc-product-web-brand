import { describe, expect, it } from "vitest"

import {
  appendGenerationPart,
  createInitialGenerationParts,
  formatGenerationPartNumber,
  getEmptyGenerationPartKeys,
  INITIAL_CREATE_PART_COUNT,
  isSameGenerationParts,
  removeGenerationPart,
  renameGenerationPart,
} from "./generationParts"

describe("generationParts", () => {
  it("처음 줄을 개수만큼 고유한 key와 빈 이름으로 만든다", () => {
    const parts = createInitialGenerationParts(INITIAL_CREATE_PART_COUNT)

    expect(parts).toHaveLength(4)
    expect(parts.every((part) => part.name === "")).toBe(true)
    expect(new Set(parts.map((part) => part.key)).size).toBe(4)
    expect(createInitialGenerationParts(0)).toEqual([])
  })

  it("줄을 추가하면 맨 아래에 새 key를 가진 빈 줄이 붙는다", () => {
    const initial = createInitialGenerationParts(2)
    const next = appendGenerationPart(initial)

    expect(next).toHaveLength(3)
    expect(next.slice(0, 2)).toEqual(initial)
    expect(next[2]?.name).toBe("")
    expect(initial.some((part) => part.key === next[2]?.key)).toBe(false)
  })

  it("줄을 삭제하고 이름을 바꾸면 남은 줄의 번호를 01부터 다시 매긴다", () => {
    let parts = createInitialGenerationParts(3)
    const [first, second, third] = parts
    if (!first || !second || !third) throw new Error("초기 줄 부족")

    parts = renameGenerationPart(parts, first.key, "PM")
    parts = renameGenerationPart(parts, second.key, "Design")
    parts = renameGenerationPart(parts, third.key, "Web")

    const afterRemove = removeGenerationPart(parts, second.key)
    expect(afterRemove.map((part) => part.name)).toEqual(["PM", "Web"])
    expect(
      afterRemove.map((_, index) => formatGenerationPartNumber(index)),
    ).toEqual(["01", "02"])
    expect(formatGenerationPartNumber(9)).toBe("10")
  })

  it("빈 문자열이나 공백만 있는 파트명을 빈칸으로 찾는다", () => {
    const parts = [
      { key: "k1", name: "PM" },
      { key: "k2", name: "" },
      { key: "k3", name: "   \t " },
      { key: "k4", name: " Design " },
    ]

    expect(getEmptyGenerationPartKeys(parts)).toEqual(["k2", "k3"])
    expect(
      getEmptyGenerationPartKeys([
        { key: "k1", name: "PM" },
        { key: "k4", name: "Design" },
      ]),
    ).toEqual([])
  })

  it("두 파트 목록의 길이와 이름이 순서대로 같을 때만 같은 것으로 본다", () => {
    const a = [
      { key: "a1", name: "PM" },
      { key: "a2", name: "Design" },
    ]
    const sameNames = [
      { key: "b1", name: "PM" },
      { key: "b2", name: "Design" },
    ]
    const differentName = [
      { key: "b1", name: "PM" },
      { key: "b2", name: "Web" },
    ]
    const differentLength = [{ key: "b1", name: "PM" }]

    expect(isSameGenerationParts([], [])).toBe(true)
    expect(isSameGenerationParts(a, sameNames)).toBe(true)
    expect(isSameGenerationParts(a, differentName)).toBe(false)
    expect(isSameGenerationParts(a, differentLength)).toBe(false)
  })
})
