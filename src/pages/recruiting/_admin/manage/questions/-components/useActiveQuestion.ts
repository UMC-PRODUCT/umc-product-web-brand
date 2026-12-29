import { type FocusEvent, useEffect, useRef, useState } from "react"

const ACTIVATABLE_SELECTOR = "[data-activatable]"

export function useActiveQuestion() {
  const [activeId, setActiveId] = useState<string | null>(null)
  const isPointerPressed = useRef(false)

  useEffect(() => {
    const press = () => {
      isPointerPressed.current = true
    }
    const release = () => {
      isPointerPressed.current = false
    }
    const deactivateOutside = (event: MouseEvent) => {
      const isInsideQuestion =
        event.target instanceof Element &&
        event.target.closest(ACTIVATABLE_SELECTOR) !== null
      if (!isInsideQuestion) setActiveId(null)
    }
    document.addEventListener("pointerdown", press, true)
    document.addEventListener("pointerup", release, true)
    document.addEventListener("pointercancel", release, true)
    document.addEventListener("click", deactivateOutside, true)
    return () => {
      document.removeEventListener("pointerdown", press, true)
      document.removeEventListener("pointerup", release, true)
      document.removeEventListener("pointercancel", release, true)
      document.removeEventListener("click", deactivateOutside, true)
    }
  }, [])

  const getActivationProps = (questionId: string) => ({
    "data-activatable": "",
    onClick: () => setActiveId(questionId),
    onFocus: () => {
      if (!isPointerPressed.current) setActiveId(questionId)
    },
    onBlur: (event: FocusEvent<HTMLElement>) => {
      const next = event.relatedTarget
      const isKeyboardLeaving =
        !isPointerPressed.current &&
        next !== null &&
        !event.currentTarget.contains(next)
      if (isKeyboardLeaving) setActiveId(null)
    },
  })

  return { activeId, getActivationProps }
}

export type ActiveQuestion = ReturnType<typeof useActiveQuestion>
