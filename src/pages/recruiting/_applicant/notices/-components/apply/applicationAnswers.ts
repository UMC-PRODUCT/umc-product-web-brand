import {
  type ApplicationAnswerDraft,
  type ApplicationAnswerDrafts,
  type ApplicationAnswerRequest,
  type ApplyFormQuestion,
  type ApplyFormSection,
  type SubmitApplicationRequest,
} from "@/api/application.types"
import { type ChallengerTrack } from "@/api/applicationForm.types"
import { isSelectableDateText } from "@/components/recruiting/date-field/dateValue"
import { sortSlots } from "@/components/recruiting/interview-schedule/interviewSlots"

import {
  type ApplicationStepPlan,
  FIRST_CHOICE_QUESTION_ID,
} from "./applicationSteps"
import { normalizePortfolioLink } from "./portfolioLink"

export interface MissingRequiredQuestion {
  stepIndex: number
  // 문항 id. 희망 파트는 FIRST_CHOICE_QUESTION_ID
  questionId: string
}

function hasText(draft: ApplicationAnswerDraft | undefined): boolean {
  return (draft?.text ?? "").trim().length > 0
}

function hasFile(draft: ApplicationAnswerDraft | undefined): boolean {
  return (draft?.files ?? []).length > 0
}

export function isQuestionAnswered(
  question: ApplyFormQuestion,
  draft: ApplicationAnswerDraft | undefined,
): boolean {
  switch (question.type) {
    case "SHORT_TEXT":
    case "LONG_TEXT":
      return hasText(draft)
    case "RADIO":
    case "CHECKBOX":
    case "DROPDOWN":
      return (draft?.optionIds ?? []).length > 0
    case "SCHEDULE":
      return (draft?.times ?? []).length > 0
    case "FILE":
      return hasFile(draft)
    case "PORTFOLIO":
      // 링크로 읽히지 않는 글은 첨부로 보지 않는다
      return (
        normalizePortfolioLink(draft?.text ?? "") !== null || hasFile(draft)
      )
    case "DATE":
      // 있는 날짜이고 오늘까지인 날짜만 답으로 본다. 오늘은 부를 때 읽는다
      return isSelectableDateText((draft?.text ?? "").trim())
  }
}

// 선택 문항이어도 제출을 막는 답. 값이 있는데 날짜나 링크로 읽을 수 없으면 조용히 버리지 않고 고치게 한다
function hasInvalidAnswer(
  question: ApplyFormQuestion,
  draft: ApplicationAnswerDraft | undefined,
): boolean {
  return (
    (question.type === "DATE" || question.type === "PORTFOLIO") &&
    hasText(draft) &&
    !isQuestionAnswered(question, draft)
  )
}

// 고른 파트 단계에 그려진 필수 문항 중 답이 없는 문항과, 선택 문항이지만 쓴 답이 올바르지 않은 문항
// (잘못된 날짜 등)을 화면 순서대로 돌려준다. 희망 파트는 필수다. 제출 전 검사와 파트 단계로 들어갈 때의 검사가 같은 함수를 쓴다
export function findMissingRequiredQuestions(
  plan: ApplicationStepPlan,
  answers: ApplicationAnswerDrafts,
  firstChoice: ChallengerTrack | null,
): MissingRequiredQuestion[] {
  const missing: MissingRequiredQuestion[] = []
  plan.steps.forEach((step, stepIndex) => {
    for (const item of step.items) {
      if (item.kind === "part-choice") {
        if (firstChoice === null) {
          missing.push({ stepIndex, questionId: FIRST_CHOICE_QUESTION_ID })
        }
        continue
      }
      const { question } = item
      const draft = answers[question.questionId]
      if (
        (question.required && !isQuestionAnswered(question, draft)) ||
        hasInvalidAnswer(question, draft)
      ) {
        missing.push({ stepIndex, questionId: question.questionId })
      }
    }
  })
  return missing
}

function toAnswerRequest(
  question: ApplyFormQuestion,
  draft: ApplicationAnswerDraft | undefined,
): ApplicationAnswerRequest | null {
  if (!draft) return null
  const { questionId } = question

  switch (question.type) {
    case "SHORT_TEXT":
    case "LONG_TEXT":
      return hasText(draft) ? { questionId, textValue: draft.text } : null
    case "RADIO":
    case "CHECKBOX":
    case "DROPDOWN": {
      const optionIds = [...new Set(draft.optionIds ?? [])]
      return optionIds.length > 0
        ? { questionId, selectedOptionIds: optionIds }
        : null
    }
    case "SCHEDULE": {
      const times = sortSlots([...new Set(draft.times ?? [])])
      return times.length > 0 ? { questionId, times } : null
    }
    case "FILE":
      return hasFile(draft)
        ? { questionId, fileIds: (draft.files ?? []).map((f) => f.fileId) }
        : null
    case "PORTFOLIO": {
      // 링크와 파일은 함께 보내지 않는다. 파일이 있으면 파일을 보낸다.
      // 링크는 scheme을 붙인 주소로 보내고, 링크로 읽을 수 없는 글은 보내지 않는다(제출 전 검사가 먼저 막는다)
      if (hasFile(draft)) {
        return {
          questionId,
          fileIds: (draft.files ?? []).map((f) => f.fileId),
        }
      }
      const link = normalizePortfolioLink(draft.text ?? "")
      return link ? { questionId, textValue: link } : null
    }
    case "DATE": {
      // 읽을 수 없거나 미래인 날짜는 보내지 않는다. 제출 전 검사가 먼저 막는다
      const text = (draft.text ?? "").trim()
      return isSelectableDateText(text) ? { questionId, textValue: text } : null
    }
  }
}

// 제출 요청을 만든다. 공통 섹션과 고른 파트 섹션의 문항만 담고, 답이 없는 문항과 빈 배열은 뺀다.
// 다른 파트 문항에 답해서 보내면 서버가 RECRUITING-0324로 거절한다
export function buildSubmitRequest(
  noticeId: string,
  firstChoice: ChallengerTrack,
  sections: readonly ApplyFormSection[],
  answers: ApplicationAnswerDrafts,
): SubmitApplicationRequest {
  const included = sections
    .filter(
      (section) => section.type === "COMMON" || section.track === firstChoice,
    )
    .sort((a, b) => Number(a.orderNo) - Number(b.orderNo))

  const requests: ApplicationAnswerRequest[] = []
  for (const section of included) {
    const questions = [...section.questions].sort(
      (a, b) => Number(a.orderNo) - Number(b.orderNo),
    )
    for (const question of questions) {
      const request = toAnswerRequest(question, answers[question.questionId])
      if (request) requests.push(request)
    }
  }

  return { noticeId, firstChoice, answers: requests }
}
