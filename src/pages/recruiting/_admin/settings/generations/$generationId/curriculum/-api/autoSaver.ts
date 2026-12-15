export const AUTO_SAVE_DELAY_MS = 800

interface AutoSaverCallbacks {
  save: () => Promise<void>
  onFailed: (error: unknown) => void
}

export interface AutoSaver {
  schedule: () => void
  flush: () => Promise<boolean>
  discard: () => void
  dispose: () => void
}

export function createAutoSaver(
  getCallbacks: () => AutoSaverCallbacks,
  delayMs = AUTO_SAVE_DELAY_MS,
): AutoSaver {
  let isDirty = false
  let timer: ReturnType<typeof setTimeout> | null = null
  let running: Promise<boolean> | null = null

  const clearTimer = () => {
    if (timer !== null) clearTimeout(timer)
    timer = null
  }

  const saveWhileDirty = async () => {
    while (isDirty) {
      isDirty = false
      try {
        await getCallbacks().save()
      } catch (error) {
        isDirty = true
        getCallbacks().onFailed(error)
        return false
      }
    }
    return true
  }

  const start = (): Promise<boolean> => {
    clearTimer()
    if (running) return running
    const current = saveWhileDirty().then((succeeded) => {
      running = null
      if (succeeded && isDirty && timer === null) void start()
      return succeeded
    })
    running = current
    return current
  }

  return {
    schedule: () => {
      isDirty = true
      clearTimer()
      timer = setTimeout(() => void start(), delayMs)
    },
    flush: async () => {
      let succeeded = await start()
      while (succeeded && (isDirty || running)) succeeded = await start()
      return succeeded
    },
    discard: () => {
      isDirty = false
      clearTimer()
    },
    dispose: () => {
      if (timer === null) return
      void start()
    },
  }
}
