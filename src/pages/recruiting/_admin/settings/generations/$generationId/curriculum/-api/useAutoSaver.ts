import { useEffect, useRef, useState } from "react"

import { type AutoSaver, createAutoSaver } from "./autoSaver"

interface UseAutoSaverOptions {
  save: () => Promise<void>
  onFailed: (error: unknown) => void
}

export function useAutoSaver({ save, onFailed }: UseAutoSaverOptions) {
  const callbacksRef = useRef({ save, onFailed })

  useEffect(() => {
    callbacksRef.current = { save, onFailed }
  })

  const [autoSaver] = useState<AutoSaver>(() =>
    createAutoSaver(() => callbacksRef.current),
  )

  useEffect(() => () => autoSaver.dispose(), [autoSaver])

  return autoSaver
}
