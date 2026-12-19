import { describe, expect, it } from "vitest"

import {
  appendGenerationPart,
  createInitialGenerationParts,
  findPartIdsByName,
  formatGenerationPartNumber,
  fromServerGenerationParts,
  getEmptyGenerationPartKeys,
  getGenerationPartChanges,
  INITIAL_CREATE_PART_COUNT,
  isSameGenerationParts,
  linkGenerationPartIds,
  normalizeGenerationPartNames,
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

  it("두 파트 목록의 길이와 이름, partId가 순서대로 같을 때만 같은 것으로 본다", () => {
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

  it("저장된 줄을 지우고 같은 이름을 새로 더하면 이름이 같아도 바뀐 것으로 본다", () => {
    const savedParts = [{ key: "1", partId: "1", name: "PM" }]
    const replaced = [{ key: "n1", name: "PM" }]

    expect(isSameGenerationParts(replaced, savedParts)).toBe(false)
    expect(isSameGenerationParts(savedParts, savedParts)).toBe(true)
  })

  const saved = fromServerGenerationParts([
    { partId: "1", name: "PM" },
    { partId: "2", name: "Design" },
  ])
  const rename = (...names: string[]) =>
    saved.map((part, index) => ({ ...part, name: names[index] ?? part.name }))

  it("서버 파트를 partId를 key로 쓰는 줄로 바꾼다", () => {
    expect(saved).toEqual([
      { key: "1", partId: "1", name: "PM" },
      { key: "2", partId: "2", name: "Design" },
    ])
  })

  it("바뀐 것이 없으면 undefined고, 앞뒤 공백만 다른 이름은 바뀐 것이 아니다", () => {
    expect(getGenerationPartChanges(saved, saved)).toBeUndefined()
    expect(
      getGenerationPartChanges(rename(" PM ", "Design  "), saved),
    ).toBeUndefined()
  })

  it("이름이 달라진 저장된 파트는 공백을 빼서 renamed에 담는다", () => {
    expect(getGenerationPartChanges(rename("PM", " Server "), saved)).toEqual({
      renamed: [{ partId: "2", name: "Server" }],
      added: [],
      deletedIds: [],
    })
  })

  it("두 파트의 이름을 맞바꾸면 둘 다 renamed에 담는다", () => {
    expect(getGenerationPartChanges(rename("Design", "PM"), saved)).toEqual({
      renamed: [
        { partId: "1", name: "Design" },
        { partId: "2", name: "PM" },
      ],
      added: [],
      deletedIds: [],
    })
  })

  it("partId가 없는 줄은 이름을 added에, 목록에서 빠진 저장된 파트는 deletedIds에 담는다", () => {
    expect(
      getGenerationPartChanges(
        [
          { key: "1", partId: "1", name: "PM" },
          { key: "new-1", name: " Web " },
          { key: "new-2", name: "Android" },
        ],
        saved,
      ),
    ).toEqual({
      renamed: [],
      added: ["Web", "Android"],
      deletedIds: ["2"],
    })
  })

  it("이름 변경, 추가, 삭제를 한 번에 돌려준다", () => {
    expect(
      getGenerationPartChanges(
        [
          { key: "1", partId: "1", name: "Product" },
          { key: "new-1", name: "Web" },
        ],
        saved,
      ),
    ).toEqual({
      renamed: [{ partId: "1", name: "Product" }],
      added: ["Web"],
      deletedIds: ["2"],
    })
  })

  it("파트가 하나도 없던 기수에 더한 줄은 added다", () => {
    expect(
      getGenerationPartChanges([{ key: "new-1", name: "PM" }], []),
    ).toEqual({ renamed: [], added: ["PM"], deletedIds: [] })
  })

  describe("새로 저장한 파트에 partId 붙이기", () => {
    const afterSave = [
      { key: "1", partId: "1", name: "PM" },
      { key: "new-1", name: "Web" },
    ]
    const serverParts = [
      { partId: "1", name: "PM" },
      { partId: "5", name: "Web" },
    ]

    it("partId가 없는 줄을 이름으로 찾아 key와 짝을 짓는다", () => {
      expect(findPartIdsByName(afterSave, serverParts, new Set())).toEqual(
        new Map([["new-1", "5"]]),
      )
    })

    it("상세가 아직 오래된 값이라 이름이 없으면 undefined다", () => {
      expect(
        findPartIdsByName(afterSave, [{ partId: "1", name: "PM" }], new Set()),
      ).toBeUndefined()
    })

    it("방금 지운 파트나 이미 쓰는 partId는 같은 이름이어도 고르지 않는다", () => {
      // 오래된 상세에는 지운 Web(partId 4)이 아직 남아 있다
      const stale = [
        { partId: "1", name: "PM" },
        { partId: "4", name: "Web" },
      ]
      expect(
        findPartIdsByName(afterSave, stale, new Set(["4"])),
      ).toBeUndefined()
      // 저장된 줄 PM의 partId 1을 같은 이름의 새 줄에 붙이지 않는다
      expect(
        findPartIdsByName(
          [
            { key: "1", partId: "1", name: "Product" },
            { key: "new-1", name: "PM" },
          ],
          [{ partId: "1", name: "PM" }],
          new Set(),
        ),
      ).toBeUndefined()
    })

    it("줄 key를 지키고 이름은 덮지 않은 채 partId만 붙인다", () => {
      const typedMore = [
        { key: "1", partId: "1", name: "PM" },
        { key: "new-1", name: "WebX" },
      ]

      expect(
        linkGenerationPartIds(typedMore, new Map([["new-1", "5"]])),
      ).toEqual([
        { key: "1", partId: "1", name: "PM" },
        { key: "new-1", partId: "5", name: "WebX" },
      ])
    })
  })

  it("저장한 이름은 앞뒤 공백을 뺀다", () => {
    expect(
      normalizeGenerationPartNames(rename(" PM ", "Design ")).map(
        (part) => part.name,
      ),
    ).toEqual(["PM", "Design"])
  })

  it("앞뒤 공백만 다르면 같은 파트 목록으로 본다", () => {
    expect(isSameGenerationParts(rename(" PM ", "Design "), saved)).toBe(true)
  })
})
