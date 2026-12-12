import { act, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  cancelGenerationDelete,
  GENERATION_UNDO_DELETE_DELAY_MS,
  resetGenerationDeleteQueue,
  scheduleGenerationDelete,
  usePendingDeletedGenerationIds,
} from "./generationDeleteQueue"

describe("generationDeleteQueue", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    act(() => resetGenerationDeleteQueue())
    vi.useRealTimers()
  })

  it("예약하면 바로 삭제 대기 목록에 넣고, 지연 시간이 지나야 삭제 요청을 보낸 뒤 목록에서 뺀다", async () => {
    const onCommit = vi.fn(async () => {})
    const { result } = renderHook(() => usePendingDeletedGenerationIds())

    act(() => scheduleGenerationDelete({ gisuId: "11", onCommit }))

    expect(result.current.has("11")).toBe(true)
    await act(() =>
      vi.advanceTimersByTimeAsync(GENERATION_UNDO_DELETE_DELAY_MS - 1),
    )
    expect(onCommit).not.toHaveBeenCalled()

    await act(() => vi.advanceTimersByTimeAsync(1))
    expect(onCommit).toHaveBeenCalledTimes(1)
    expect(result.current.has("11")).toBe(false)
  })

  it("되돌리면 삭제 요청을 보내지 않고 대기 목록에서 뺀다", async () => {
    const onCommit = vi.fn(async () => {})
    const { result } = renderHook(() => usePendingDeletedGenerationIds())

    act(() => scheduleGenerationDelete({ gisuId: "11", onCommit }))
    let cancelled = false
    act(() => {
      cancelled = cancelGenerationDelete("11")
    })

    expect(cancelled).toBe(true)
    expect(result.current.has("11")).toBe(false)
    await act(() =>
      vi.advanceTimersByTimeAsync(GENERATION_UNDO_DELETE_DELAY_MS),
    )
    expect(onCommit).not.toHaveBeenCalled()
  })

  it("요청을 이미 보냈거나 예약이 없으면 되돌리기가 false를 돌려준다", async () => {
    const onCommit = vi.fn(async () => {})

    expect(cancelGenerationDelete("11")).toBe(false)
    scheduleGenerationDelete({ gisuId: "11", onCommit })
    await vi.advanceTimersByTimeAsync(GENERATION_UNDO_DELETE_DELAY_MS)

    expect(cancelGenerationDelete("11")).toBe(false)
  })

  it("같은 기수를 두 번 예약해도 삭제 요청은 한 번만 보낸다", async () => {
    const first = vi.fn(async () => {})
    const second = vi.fn(async () => {})

    scheduleGenerationDelete({ gisuId: "11", onCommit: first })
    scheduleGenerationDelete({ gisuId: "11", onCommit: second })
    await vi.advanceTimersByTimeAsync(GENERATION_UNDO_DELETE_DELAY_MS)

    expect(first).toHaveBeenCalledTimes(1)
    expect(second).not.toHaveBeenCalled()
  })

  it("삭제 요청이 실패하면 대기 목록에서 빼 기수를 다시 보이게 하고 onError를 부른다", async () => {
    const error = new Error("409")
    const onCommit = vi.fn(async () => {
      throw error
    })
    const onError = vi.fn()
    const { result } = renderHook(() => usePendingDeletedGenerationIds())

    act(() => scheduleGenerationDelete({ gisuId: "11", onCommit, onError }))
    await act(() =>
      vi.advanceTimersByTimeAsync(GENERATION_UNDO_DELETE_DELAY_MS),
    )

    expect(result.current.has("11")).toBe(false)
    expect(onError).toHaveBeenCalledWith(error)
  })

  it("delayMs로 지연 시간을 바꿀 수 있다", async () => {
    const onCommit = vi.fn(async () => {})

    scheduleGenerationDelete({ gisuId: "11", onCommit, delayMs: 100 })
    await vi.advanceTimersByTimeAsync(100)

    expect(onCommit).toHaveBeenCalledTimes(1)
  })
})
