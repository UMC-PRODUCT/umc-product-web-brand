import {
  type ChallengerTrack,
  type RecruitingApplicationFormV2Question,
  type RecruitingApplicationFormV2Section,
} from "@/api/applicationForm.types"

// 희망 파트(firstChoice)는 양식 문항이 아니라서 문항 id 대신 쓰는 고정 id
export const FIRST_CHOICE_QUESTION_ID = "first-choice"

export type ApplicationStepKind = "common" | "track"

export type ApplicationStepItem =
  | { kind: "part-choice"; number: string }
  | {
      kind: "question"
      question: RecruitingApplicationFormV2Question
      number: string
    }

export interface ApplicationStep {
  kind: ApplicationStepKind
  items: ApplicationStepItem[]
}

export interface ApplicationStepPlan {
  steps: ApplicationStep[]
  // 파트 섹션의 track을 순서대로, 중복 없이
  parts: ChallengerTrack[]
  // 희망 파트를 그리는 단계 index. 파트 섹션이 없으면 null
  partChoiceStepIndex: number | null
  // 파트 단계 index. 파트 섹션이 없으면 null
  trackStepIndex: number | null
}

function byOrderNo<T extends { orderNo: string }>(a: T, b: T): number {
  const left = Number(a.orderNo)
  const right = Number(b.orderNo)
  if (Number.isNaN(left) || Number.isNaN(right)) return 0
  return left - right
}

export function formatQuestionNumber(index: number): string {
  return String(index + 1).padStart(2, "0")
}

// 양식 섹션을 지원 단계로 나눈다.
// - 공통 섹션은 각각 한 단계
// - 파트 섹션은 처음 나온 자리에 한 단계로 합치고, 고른 파트(firstChoice)의 섹션만 그린다
// - 희망 파트 선택은 파트 단계 바로 앞 단계의 첫 문항. 파트 단계가 맨 앞이면 파트 단계의 첫 문항
// - 문항 번호는 단계마다 01부터이고 희망 파트가 있는 단계는 희망 파트가 01이다
export function buildApplicationSteps(
  sections: readonly RecruitingApplicationFormV2Section[],
  firstChoice: ChallengerTrack | null,
): ApplicationStepPlan {
  const ordered = [...sections].sort(byOrderNo)
  const parts: ChallengerTrack[] = []
  for (const section of ordered) {
    if (section.type === "TRACK" && !parts.includes(section.track)) {
      parts.push(section.track)
    }
  }

  const drafts: {
    kind: ApplicationStepKind
    questions: RecruitingApplicationFormV2Question[]
  }[] = []
  let trackStepIndex: number | null = null
  for (const section of ordered) {
    if (section.type === "COMMON") {
      drafts.push({ kind: "common", questions: sortedQuestions(section) })
      continue
    }
    if (trackStepIndex === null) {
      trackStepIndex = drafts.length
      drafts.push({ kind: "track", questions: [] })
    }
    if (section.track === firstChoice) {
      drafts[trackStepIndex]?.questions.push(...sortedQuestions(section))
    }
  }

  const partChoiceStepIndex =
    trackStepIndex === null ? null : Math.max(trackStepIndex - 1, 0)

  const steps = drafts.map<ApplicationStep>((draft, stepIndex) => {
    const items: ApplicationStepItem[] = []
    if (stepIndex === partChoiceStepIndex) {
      items.push({ kind: "part-choice", number: formatQuestionNumber(0) })
    }
    for (const question of draft.questions) {
      items.push({
        kind: "question",
        question,
        number: formatQuestionNumber(items.length),
      })
    }
    return { kind: draft.kind, items }
  })

  return { steps, parts, partChoiceStepIndex, trackStepIndex }
}

function sortedQuestions(
  section: RecruitingApplicationFormV2Section,
): RecruitingApplicationFormV2Question[] {
  return [...section.questions].sort(byOrderNo)
}
