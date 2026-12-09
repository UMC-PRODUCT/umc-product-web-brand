import { act, renderHook } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { type ChapterQuota, type QuotaSnapshot } from "./headcountTypes"
import { useQuotaDraft } from "./useQuotaDraft"

const OTTER: ChapterQuota = {
  chapterId: "otter",
  chapterName: "수달",
  status: "auto",
  updatedAt: new Date(2026, 10, 26, 2, 30),
  parts: [{ partId: "pm", label: "PM", applicantCount: 10 }],
  rows: [
    {
      schoolId: "ha",
      schoolName: "하국대",
      hasApplicants: true,
      quotaByPart: { pm: 5 },
    },
    {
      schoolId: "pa",
      schoolName: "파국대",
      hasApplicants: true,
      quotaByPart: { pm: 5 },
    },
  ],
}

const AXOLOTL: ChapterQuota = {
  ...OTTER,
  chapterId: "axolotl",
  chapterName: "우파루파",
  rows: [
    {
      schoolId: "ka",
      schoolName: "카국대",
      hasApplicants: true,
      quotaByPart: { pm: 5 },
    },
    {
      schoolId: "ta",
      schoolName: "타국대",
      hasApplicants: true,
      quotaByPart: { pm: 5 },
    },
  ],
}

const FIRST_RESPONSE: QuotaSnapshot = {
  chapters: [OTTER, AXOLOTL],
  revision: "rev-1",
}
const REFETCHED_RESPONSE: QuotaSnapshot = {
  chapters: [AXOLOTL],
  revision: "rev-2",
}
const LATER_RESPONSE: QuotaSnapshot = { chapters: [OTTER], revision: "rev-3" }

const SAVED_OTTER: ChapterQuota = {
  ...OTTER,
  rows: OTTER.rows.map((row) =>
    row.schoolId === "ha" ? { ...row, quotaByPart: { pm: 4 } } : row,
  ),
}
const SAVED_RESPONSE: QuotaSnapshot = {
  chapters: [SAVED_OTTER, AXOLOTL],
  revision: "rev-2",
}

const AXOLOTL_SAVED_BY_OTHER: ChapterQuota = {
  ...AXOLOTL,
  rows: AXOLOTL.rows.map((row) =>
    row.schoolId === "ka" ? { ...row, quotaByPart: { pm: 2 } } : row,
  ),
}
const SAVED_WITH_OTHER_RESPONSE: QuotaSnapshot = {
  chapters: [SAVED_OTTER, AXOLOTL_SAVED_BY_OTHER],
  revision: "rev-3",
}

const HA_PM = { schoolId: "ha", partId: "pm" }
const PA_PM = { schoolId: "pa", partId: "pm" }
const KA_PM = { schoolId: "ka", partId: "pm" }

function renderDraft() {
  return renderHook(({ server }) => useQuotaDraft(server), {
    initialProps: { server: FIRST_RESPONSE },
  })
}

describe("useQuotaDraft", () => {
  it("칸을 고치면 그 지부만 임의 배정이 되고 저장할 수 있다", () => {
    const { result } = renderDraft()
    expect(result.current.canSave).toBe(false)

    act(() => result.current.changeQuota("otter", HA_PM, 4))

    const [otter, axolotl] = result.current.chapters
    expect(otter?.status).toBe("manual")
    expect(otter?.rows[0]?.quotaByPart).toEqual({ pm: 4 })
    expect(axolotl).toBe(AXOLOTL)
    expect(result.current.canSave).toBe(true)
  })

  it("지원자 수를 넘긴 파트에서 고친 칸만 오류가 되고 저장할 수 없다", () => {
    const { result } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 6))

    expect(result.current.isCellInvalid("otter", HA_PM)).toBe(true)
    expect(result.current.isCellInvalid("otter", PA_PM)).toBe(false)
    expect(result.current.isCellInvalid("axolotl", KA_PM)).toBe(false)
    expect(result.current.canSave).toBe(false)
  })

  it("다른 칸을 줄여 초과가 풀리면 오류도 풀린다", () => {
    const { result } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 6))
    act(() => result.current.changeQuota("otter", PA_PM, 4))

    expect(result.current.isCellInvalid("otter", HA_PM)).toBe(false)
    expect(result.current.canSave).toBe(true)
  })

  it("자동 배정은 고른 지부의 값과 상태만 바꾸고 다른 지부에서 고친 값은 그대로 둔다", () => {
    const { result } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    act(() =>
      result.current.applyAutoAssignment([
        { chapterId: "axolotl", quotaBySchoolId: new Map([["ka", { pm: 3 }]]) },
      ]),
    )

    const [otter, axolotl] = result.current.chapters
    expect(otter?.status).toBe("manual")
    expect(otter?.rows[0]?.quotaByPart).toEqual({ pm: 4 })
    expect(axolotl?.status).toBe("auto")
    expect(axolotl?.rows.map(({ quotaByPart }) => quotaByPart)).toEqual([
      { pm: 3 },
      { pm: 5 },
    ])
    expect(result.current.canSave).toBe(true)
  })

  it("저장하면 고친 칸 기록을 지워 저장 뒤에 고친 칸만 오류로 표시한다", () => {
    const { result } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 6))
    act(() => result.current.changeQuota("otter", PA_PM, 4))
    act(() => result.current.markSaved(result.current.chapters))
    expect(result.current.canSave).toBe(false)

    act(() => result.current.changeQuota("otter", PA_PM, 5))

    expect(result.current.isCellInvalid("otter", PA_PM)).toBe(true)
    expect(result.current.isCellInvalid("otter", HA_PM)).toBe(false)
  })
})

describe("useQuotaDraft 저장 버튼", () => {
  it("고쳤다가 원래 값으로 되돌리면 저장할 수 없다", () => {
    const { result } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    act(() => result.current.changeQuota("otter", HA_PM, 5))

    expect(result.current.canSave).toBe(false)
  })

  it("자동 배정 결과가 받은 값과 같으면 상태만 바뀌고 저장할 수 없다", () => {
    const { result } = renderDraft()

    act(() =>
      result.current.applyAutoAssignment([
        { chapterId: "otter", quotaBySchoolId: new Map([["ha", { pm: 5 }]]) },
      ]),
    )

    expect(result.current.chapters[0]?.status).toBe("auto")
    expect(result.current.canSave).toBe(false)
  })

  it("저장한 뒤 다음 응답을 받기 전에는 같은 값을 다시 저장할 수 없다", () => {
    const { result } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    act(() => result.current.markSaved(result.current.chapters))

    expect(result.current.canSave).toBe(false)
  })
})

describe("useQuotaDraft 다시 불러온 응답", () => {
  it("고치기 전에 새 응답을 받으면 표를 새 응답으로 바꾼다", () => {
    const { result, rerender } = renderDraft()

    rerender({ server: REFETCHED_RESPONSE })

    expect(result.current.chapters).toBe(REFETCHED_RESPONSE.chapters)
  })

  it("고치는 중에 새 응답을 받으면 고친 값을 지킨다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    rerender({ server: REFETCHED_RESPONSE })

    expect(result.current.chapters).toHaveLength(2)
    expect(result.current.chapters[0]?.rows[0]?.quotaByPart).toEqual({ pm: 4 })
    expect(result.current.canSave).toBe(true)
  })

  it("고치는 중에 받은 응답으로 저장 뒤에 표를 되돌리지 않는다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    rerender({ server: REFETCHED_RESPONSE })
    act(() => result.current.markSaved(result.current.chapters))

    expect(result.current.chapters).toHaveLength(2)
    expect(result.current.chapters[0]?.rows[0]?.quotaByPart).toEqual({ pm: 4 })
  })

  it("저장한 뒤 새 응답을 받으면 표를 새 응답으로 바꾼다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    act(() => result.current.markSaved(result.current.chapters))
    rerender({ server: REFETCHED_RESPONSE })

    expect(result.current.chapters).toBe(REFETCHED_RESPONSE.chapters)
  })
})

describe("useQuotaDraft 기준 응답", () => {
  it("처음 받은 응답을 기준으로 삼는다", () => {
    const { result } = renderDraft()

    expect(result.current.base).toBe(FIRST_RESPONSE)
  })

  it("고치기 전에 새 응답을 받으면 새 응답을 기준으로 삼는다", () => {
    const { result, rerender } = renderDraft()

    rerender({ server: REFETCHED_RESPONSE })

    expect(result.current.base).toBe(REFETCHED_RESPONSE)
  })

  it("고치는 중에 새 응답을 받으면 표를 만든 응답을 기준으로 지킨다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    rerender({ server: REFETCHED_RESPONSE })

    expect(result.current.base).toBe(FIRST_RESPONSE)
  })

  it("저장 뒤 받은 응답은 다시 고치는 중이어도 기준으로 삼고 고친 값은 지킨다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    act(() => result.current.markSaved(result.current.chapters))
    act(() => result.current.changeQuota("otter", PA_PM, 3))
    rerender({ server: SAVED_RESPONSE })

    expect(result.current.base).toBe(SAVED_RESPONSE)
    expect(result.current.chapters[0]?.rows[1]?.quotaByPart).toEqual({ pm: 3 })
  })

  it("저장 뒤 다시 고치는 중에 받은 응답에 다른 사람이 저장한 값이 섞여 있으면 기준으로 삼지 않는다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    const savedChapters = result.current.chapters
    act(() => result.current.markSaved(savedChapters))
    act(() => result.current.changeQuota("otter", PA_PM, 3))
    rerender({ server: SAVED_WITH_OTHER_RESPONSE })

    expect(result.current.base).toEqual({
      chapters: savedChapters,
      revision: "rev-1",
    })
    expect(result.current.chapters[0]?.rows[1]?.quotaByPart).toEqual({ pm: 3 })
  })

  it("저장 뒤 응답을 받은 다음부터는 고치는 중에 받은 응답을 기준으로 삼지 않는다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    act(() => result.current.markSaved(result.current.chapters))
    rerender({ server: REFETCHED_RESPONSE })
    act(() => result.current.changeQuota("axolotl", KA_PM, 2))
    rerender({ server: LATER_RESPONSE })

    expect(result.current.base).toBe(REFETCHED_RESPONSE)
  })

  it("같은 값으로 새로 만든 응답 객체는 새 응답으로 보지 않는다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    act(() => result.current.markSaved(result.current.chapters))
    rerender({ server: { ...FIRST_RESPONSE } })
    act(() => result.current.changeQuota("otter", PA_PM, 3))
    rerender({ server: SAVED_RESPONSE })

    expect(result.current.base).toBe(SAVED_RESPONSE)
  })
})

describe("useQuotaDraft 저장 요청 중에 고친 값", () => {
  it("저장 뒤 받은 응답을 기준으로 삼되 표는 덮지 않고 다시 저장할 수 있다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    const savedChapters = result.current.chapters
    act(() => result.current.changeQuota("otter", PA_PM, 3))
    act(() => result.current.markSaved(savedChapters))
    rerender({ server: SAVED_RESPONSE })

    expect(result.current.base).toBe(SAVED_RESPONSE)
    expect(
      result.current.chapters[0]?.rows.map(({ quotaByPart }) => quotaByPart),
    ).toEqual([{ pm: 4 }, { pm: 3 }])
    expect(result.current.canSave).toBe(true)
  })

  it("저장 뒤 받은 응답에 다른 사람이 저장한 값이 섞여 있으면 기준으로 삼지 않는다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    const savedChapters = result.current.chapters
    act(() => result.current.changeQuota("otter", PA_PM, 3))
    act(() => result.current.markSaved(savedChapters))
    rerender({ server: SAVED_WITH_OTHER_RESPONSE })

    expect(result.current.base).toEqual({
      chapters: savedChapters,
      revision: "rev-1",
    })
    expect(
      result.current.chapters[0]?.rows.map(({ quotaByPart }) => quotaByPart),
    ).toEqual([{ pm: 4 }, { pm: 3 }])
    expect(result.current.canSave).toBe(true)
  })

  it("저장 요청 중에 원래 값으로 되돌린 칸은 다른 사람 저장이 섞인 응답을 받은 뒤에도 저장할 수 있다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    const savedChapters = result.current.chapters
    act(() => result.current.changeQuota("otter", HA_PM, 5))
    act(() => result.current.markSaved(savedChapters))
    rerender({ server: SAVED_WITH_OTHER_RESPONSE })

    expect(result.current.base.revision).toBe("rev-1")
    expect(result.current.chapters[0]?.rows[0]?.quotaByPart).toEqual({ pm: 5 })
    expect(result.current.canSave).toBe(true)
  })

  it("저장 요청 중에 고친 칸은 저장 뒤에도 오류 표시 대상으로 남는다", () => {
    const { result } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    const savedChapters = result.current.chapters
    act(() => result.current.changeQuota("otter", PA_PM, 7))
    act(() => result.current.markSaved(savedChapters))

    expect(result.current.isCellInvalid("otter", PA_PM)).toBe(true)
  })
})
