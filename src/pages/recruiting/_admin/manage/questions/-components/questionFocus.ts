export function getQuestionElementId(questionId: string): string {
  return `question-setting-${questionId}`
}

export function getAddButtonId(sectionId: string): string {
  return `question-add-${sectionId}`
}

export function focusEmptyField(questionId: string) {
  const element = document.getElementById(getQuestionElementId(questionId))
  if (!element) return
  const inputs = [
    ...element.querySelectorAll<HTMLInputElement>("input[type='text']"),
  ]
  const target =
    inputs.find((input) => input.value.trim() === "") ?? inputs.at(0)
  element.scrollIntoView?.({ block: "center" })
  target?.focus({ preventScroll: true })
}

export function focusAddButton(sectionId: string) {
  document.getElementById(getAddButtonId(sectionId))?.focus()
}
