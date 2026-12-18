import {
  type ApplicationAnswerDraft,
  type ApplicationAnswerDrafts,
  type ApplicationAnswerRequest,
  type SubmitApplicationRequest,
} from "@/api/application.types"
import {
  type ChallengerTrack,
  type RecruitingApplicationFormV2Question,
  type RecruitingApplicationFormV2Section,
} from "@/api/applicationForm.types"
import { sortSlots } from "@/components/recruiting/interview-schedule/interviewSlots"

import {
  type ApplicationStepPlan,
  FIRST_CHOICE_QUESTION_ID,
} from "./applicationSteps"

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
  question: RecruitingApplicationFormV2Question,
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
      return hasText(draft) || hasFile(draft)
  }
}

// 고른 파트 단계에 그려진 필수 문항 중 답이 없는 문항을 화면 순서대로 돌려준다.
// 희망 파트는 필수다. 제출 전 검사와 파트 단계로 들어갈 때의 검사가 같은 함수를 쓴다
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
      if (
        question.required &&
        !isQuestionAnswered(question, answers[question.questionId])
      ) {
        missing.push({ stepIndex, questionId: question.questionId })
      }
    }
  })
  return missing
}

function toAnswerRequest(
  question: RecruitingApplicationFormV2Question,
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
    case "PORTFOLIO":
      // 링크와 파일은 함께 보내지 않는다. 파일이 있으면 파일을 보낸다
      if (hasFile(draft)) {
        return {
          questionId,
          fileIds: (draft.files ?? []).map((f) => f.fileId),
        }
      }
      return hasText(draft) ? { questionId, textValue: draft.text } : null
  }
}

// 제출 요청을 만든다. 공통 섹션과 고른 파트 섹션의 문항만 담고, 답이 없는 문항과 빈 배열은 뺀다.
// 다른 파트 문항에 답해서 보내면 서버가 RECRUITING-0324로 거절한다
export function buildSubmitRequest(
  noticeId: string,
  firstChoice: ChallengerTrack,
  sections: readonly RecruitingApplicationFormV2Section[],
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
