import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { AUTO_SAVE_DELAY_MS, createAutoSaver } from "./autoSaver"

function setup(save = vi.fn(() => Promise.resolve())) {
  const onFailed = vi.fn()
  const autoSaver = createAutoSaver(() => ({ save, onFailed }))
  return { autoSaver, save, onFailed }
}

describe("createAutoSaver", () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it("연달아 바꿔도 입력이 멈춘 뒤 한 번만 저장한다", async () => {
    const { autoSaver, save } = setup()

    autoSaver.schedule()
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS - 1)
    autoSaver.schedule()
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS)

    expect(save).toHaveBeenCalledTimes(1)
  })

  it("저장하는 동안 바뀐 내용은 끝난 뒤 이어서 저장한다", async () => {
    let finishFirst = () => {}
    const save = vi
      .fn<() => Promise<void>>()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishFirst = resolve
          }),
      )
      .mockResolvedValue(undefined)
    const { autoSaver } = setup(save)

    autoSaver.schedule()
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS)
    autoSaver.schedule()
    const flushed = autoSaver.flush()
    finishFirst()

    await expect(flushed).resolves.toBe(true)
    expect(save).toHaveBeenCalledTimes(2)
  })

  it("flush는 기다리지 않고 바로 저장한다", async () => {
    const { autoSaver, save } = setup()

    autoSaver.schedule()

    await expect(autoSaver.flush()).resolves.toBe(true)
    expect(save).toHaveBeenCalledTimes(1)
  })

  it("저장에 실패하면 알리고 flush는 false를 준다", async () => {
    const error = new Error("fail")
    const { autoSaver, onFailed } = setup(vi.fn(() => Promise.reject(error)))

    autoSaver.schedule()

    await expect(autoSaver.flush()).resolves.toBe(false)
    expect(onFailed).toHaveBeenCalledWith(error)
  })

  it("discard하면 예약한 저장을 하지 않는다", async () => {
    const { autoSaver, save } = setup()

    autoSaver.schedule()
    autoSaver.discard()
    await vi.advanceTimersByTimeAsync(AUTO_SAVE_DELAY_MS)

    expect(save).not.toHaveBeenCalled()
  })

  it("dispose하면 기다리던 저장을 바로 보낸다", () => {
    const { autoSaver, save } = setup()

    autoSaver.schedule()
    autoSaver.dispose()

    expect(save).toHaveBeenCalledTimes(1)
  })

  it("저장에 실패한 내용이 남아 있으면 dispose할 때 다시 저장한다", async () => {
    const save = vi
      .fn<() => Promise<void>>()
      .mockRejectedValueOnce(new Error("fail"))
      .mockResolvedValue(undefined)
    const { autoSaver } = setup(save)

    autoSaver.schedule()
    await autoSaver.flush()
    autoSaver.dispose()

    expect(save).toHaveBeenCalledTimes(2)
  })

  it("discard한 뒤에는 dispose해도 저장하지 않는다", async () => {
    const save = vi.fn(() => Promise.reject(new Error("conflict")))
    const { autoSaver } = setup(save)

    autoSaver.schedule()
    await autoSaver.flush()
    autoSaver.discard()
    autoSaver.dispose()

    expect(save).toHaveBeenCalledTimes(1)
  })
})
