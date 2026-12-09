import { act, renderHook } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import { type ChapterQuota } from "./headcountTypes"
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

const AXOLOTL: ChapterQuota = { ...OTTER, chapterId: "axolotl" }

const FIRST_RESPONSE: readonly ChapterQuota[] = [OTTER, AXOLOTL]
const REFETCHED_RESPONSE: readonly ChapterQuota[] = [AXOLOTL]

const HA_PM = { schoolId: "ha", partId: "pm" }
const PA_PM = { schoolId: "pa", partId: "pm" }

function renderDraft() {
  return renderHook(({ serverChapters }) => useQuotaDraft(serverChapters), {
    initialProps: { serverChapters: FIRST_RESPONSE },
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
    expect(result.current.isCellInvalid("axolotl", HA_PM)).toBe(false)
    expect(result.current.canSave).toBe(false)
  })

  it("다른 칸을 줄여 초과가 풀리면 오류도 풀린다", () => {
    const { result } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 6))
    act(() => result.current.changeQuota("otter", PA_PM, 4))

    expect(result.current.isCellInvalid("otter", HA_PM)).toBe(false)
    expect(result.current.canSave).toBe(true)
  })

  it("자동 배정은 고른 지부의 상태만 바꾸고 저장할 수 있게 한다", () => {
    const { result } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    act(() => result.current.markAutoAssigned(["axolotl"]))

    expect(result.current.chapters.map(({ status }) => status)).toEqual([
      "manual",
      "auto",
    ])
    expect(result.current.canSave).toBe(true)
  })

  it("저장하면 고친 칸 기록을 지워 저장 뒤에 고친 칸만 오류로 표시한다", () => {
    const { result } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 6))
    act(() => result.current.changeQuota("otter", PA_PM, 4))
    act(() => result.current.markSaved())
    expect(result.current.canSave).toBe(false)

    act(() => result.current.changeQuota("otter", PA_PM, 5))

    expect(result.current.isCellInvalid("otter", PA_PM)).toBe(true)
    expect(result.current.isCellInvalid("otter", HA_PM)).toBe(false)
  })
})

describe("useQuotaDraft 다시 불러온 응답", () => {
  it("고치기 전에 새 응답을 받으면 표를 새 응답으로 바꾼다", () => {
    const { result, rerender } = renderDraft()

    rerender({ serverChapters: REFETCHED_RESPONSE })

    expect(result.current.chapters).toBe(REFETCHED_RESPONSE)
  })

  it("고치는 중에 새 응답을 받으면 고친 값을 지킨다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    rerender({ serverChapters: REFETCHED_RESPONSE })

    expect(result.current.chapters).toHaveLength(2)
    expect(result.current.chapters[0]?.rows[0]?.quotaByPart).toEqual({ pm: 4 })
    expect(result.current.canSave).toBe(true)
  })

  it("고치는 중에 받은 응답으로 저장 뒤에 표를 되돌리지 않는다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    rerender({ serverChapters: REFETCHED_RESPONSE })
    act(() => result.current.markSaved())

    expect(result.current.chapters).toHaveLength(2)
    expect(result.current.chapters[0]?.rows[0]?.quotaByPart).toEqual({ pm: 4 })
  })

  it("저장한 뒤 새 응답을 받으면 표를 새 응답으로 바꾼다", () => {
    const { result, rerender } = renderDraft()

    act(() => result.current.changeQuota("otter", HA_PM, 4))
    act(() => result.current.markSaved())
    rerender({ serverChapters: REFETCHED_RESPONSE })

    expect(result.current.chapters).toBe(REFETCHED_RESPONSE)
  })
})
