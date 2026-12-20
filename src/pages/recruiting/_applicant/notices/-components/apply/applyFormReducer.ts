import {
  type ApplicationAnswerDraft,
  type ApplicationAnswerDrafts,
} from "@/api/application.types"
import { type ChallengerTrack } from "@/api/applicationForm.types"

import { FIRST_CHOICE_QUESTION_ID } from "./applicationSteps"

export interface ApplyFormState {
  stepIndex: number
  firstChoice: ChallengerTrack | null
  // questionId → 답. 파트를 바꿔도 다른 파트 문항의 답은 남겨 두고 제출할 때만 뺀다
  answers: ApplicationAnswerDrafts
  // 필수 문항 확인에서 빠졌다고 알린 문항 id. 답하면 강조가 풀린다
  flaggedQuestionIds: string[]
}

export type ApplyFormAction =
  | { type: "go-to-step"; stepIndex: number }
  | { type: "set-first-choice"; firstChoice: ChallengerTrack }
  | {
      type: "set-answer"
      questionId: string
      answer: ApplicationAnswerDraft
    }
  | { type: "flag-questions"; questionIds: string[] }

export const INITIAL_APPLY_FORM_STATE: ApplyFormState = {
  stepIndex: 0,
  firstChoice: null,
  answers: {},
  flaggedQuestionIds: [],
}

export function applyFormReducer(
  state: ApplyFormState,
  action: ApplyFormAction,
): ApplyFormState {
  switch (action.type) {
    case "go-to-step":
      return { ...state, stepIndex: action.stepIndex }
    case "set-first-choice":
      return {
        ...state,
        firstChoice: action.firstChoice,
        flaggedQuestionIds: state.flaggedQuestionIds.filter(
          (id) => id !== FIRST_CHOICE_QUESTION_ID,
        ),
      }
    case "set-answer":
      return {
        ...state,
        answers: { ...state.answers, [action.questionId]: action.answer },
      }
    case "flag-questions":
      return { ...state, flaggedQuestionIds: action.questionIds }
  }
}

function hasAnswerContent(answer: ApplicationAnswerDraft): boolean {
  return (
    (answer.text ?? "").trim().length > 0 ||
    (answer.optionIds ?? []).length > 0 ||
    (answer.times ?? []).length > 0 ||
    (answer.files ?? []).length > 0
  )
}

// 작성한 내용이 있는지. 페이지를 나갈 때 확인 모달을 띄울지 정한다
export function hasWrittenContent(state: ApplyFormState): boolean {
  return (
    state.firstChoice !== null ||
    Object.values(state.answers).some(hasAnswerContent)
  )
}
