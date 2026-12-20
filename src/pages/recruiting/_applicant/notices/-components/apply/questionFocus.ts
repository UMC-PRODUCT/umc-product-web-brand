// 필수 문항 확인에서 "확인하기"를 눌렀을 때 해당 문항으로 이동하기 위한 DOM 도우미
export function getQuestionElementId(questionId: string): string {
  return `application-question-${questionId}`
}

const FOCUSABLE_SELECTOR =
  'textarea, input:not([type="hidden"]), button:not([disabled]), [role="combobox"], [tabindex="0"]'

export function focusQuestion(questionId: string): boolean {
  const element = document.getElementById(getQuestionElementId(questionId))
  if (!element) return false
  element.scrollIntoView?.({ block: "center" })
  const target = element.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
  ;(target ?? element).focus({ preventScroll: true })
  return true
}
