import { type ApplyQuestionType } from "@/api/application.types"
import { type MyInfo } from "@/api/member.types"
import {
  type QuestionAuthor,
  type TemplateOption,
  type TemplateQuestion,
  type TemplateSection,
} from "@/api/questionTemplate.types"

export type QuestionEditorRole = Exclude<QuestionAuthor, "DEFAULT">

export const SELECTABLE_QUESTION_TYPES = [
  "SHORT_TEXT",
  "LONG_TEXT",
  "RADIO",
  "CHECKBOX",
  "FILE",
] as const satisfies readonly ApplyQuestionType[]

export type SelectableQuestionType = (typeof SELECTABLE_QUESTION_TYPES)[number]

export function isSelectableQuestionType(
  type: string,
): type is SelectableQuestionType {
  return (SELECTABLE_QUESTION_TYPES as readonly string[]).includes(type)
}

function isChoiceType(type: ApplyQuestionType): boolean {
  return type === "RADIO" || type === "CHECKBOX"
}

export function getQuestionEditorRole(
  me: MyInfo,
  gisuId: string,
): QuestionEditorRole {
  const hasCentralRole = me.challengerRoles.some(
    (role) => role.gisuId === gisuId && role.organizationType === "CENTRAL",
  )
  return me.isSuperAdmin || hasCentralRole ? "CENTRAL" : "SCHOOL"
}

export function canEditQuestion(
  question: TemplateQuestion,
  role: QuestionEditorRole,
): boolean {
  if (question.author === role) return true
  return role === "CENTRAL" && question.author === "DEFAULT"
}

export function canDeleteQuestion(
  question: TemplateQuestion,
  section: TemplateSection,
  role: QuestionEditorRole,
): boolean {
  if (question.author === role) return true
  return (
    role === "CENTRAL" &&
    question.author === "DEFAULT" &&
    section.type === "TRACK"
  )
}

export function canReorderQuestion(
  question: TemplateQuestion,
  role: QuestionEditorRole,
): boolean {
  return question.author === role
}

export function canChangeQuestionType(question: TemplateQuestion): boolean {
  return !question.hasTrackOptions && isSelectableQuestionType(question.type)
}

export function formatQuestionNumber(index: number): string {
  return String(index + 1).padStart(2, "0")
}

function createId(): string {
  return `new-${crypto.randomUUID()}`
}

export function createOption(): TemplateOption {
  return { optionId: createId(), content: "" }
}

export function createQuestion(role: QuestionEditorRole): TemplateQuestion {
  return {
    questionId: createId(),
    title: "",
    description: "",
    type: "SHORT_TEXT",
    required: true,
    author: role,
    options: [],
  }
}

export function changeQuestionType(
  question: TemplateQuestion,
  type: SelectableQuestionType,
): TemplateQuestion {
  const needsFirstOption = isChoiceType(type) && question.options.length === 0
  return {
    ...question,
    type,
    options: needsFirstOption ? [createOption()] : question.options,
  }
}

function isBlank(text: string): boolean {
  return text.trim() === ""
}

function isIncompleteQuestion(question: TemplateQuestion): boolean {
  if (isBlank(question.title)) return true
  return (
    isChoiceType(question.type) &&
    question.options.some((option) => isBlank(option.content))
  )
}

export function findIncompleteQuestionId(
  sections: readonly TemplateSection[],
  role: QuestionEditorRole,
): string | null {
  const incomplete = sections
    .flatMap((section) => section.questions)
    .find(
      (question) =>
        canEditQuestion(question, role) && isIncompleteQuestion(question),
    )
  return incomplete?.questionId ?? null
}
