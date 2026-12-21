import {
  type ApplicationAnswerDraft,
  type ApplicationAnswerDrafts,
  type ApplyFormQuestion,
  type ApplyFormSection,
  type UploadedApplicationFile,
} from "@/api/application.types"
import { type ChallengerTrack } from "@/api/applicationForm.types"
import {
  type SubmittedAnswer,
  type SubmittedAnswersResponse,
  type SubmittedSection,
} from "@/api/myApplication.types"

import {
  type ApplicationStep,
  buildApplicationSteps,
  formatQuestionNumber,
} from "../../notices/-components/apply/applicationSteps"

// 시안에 없는 문구라 디자이너 확인이 필요하다
export const DELETED_FILE_NAME = "삭제된 파일이에요."
// 서버가 파일 이름을 주지 않을 때. 시안에 없는 문구라 디자이너 확인이 필요하다
export const UNNAMED_FILE_NAME = "첨부 파일"

// 파트 단계는 어느 파트의 문항인지 들고 있어 머리글에 보여 준다. 공통 단계는 null
export interface SubmittedApplicationStep extends ApplicationStep {
  track: ChallengerTrack | null
}

export interface SubmittedApplicationData {
  steps: SubmittedApplicationStep[]
  // 서버 면접 칸과 고른 시각을 합친 값. 칸 밖의 시각도 표에 나타나게 한다
  interviewSlots: string[]
  answers: ApplicationAnswerDrafts
}

// 같은 시각이 "…Z"와 "…+09:00"처럼 다르게 적혀도 한 시각으로 본다. 읽을 수 없는 값은 글자 그대로 본다
function instantKey(value: string): string {
  const time = Date.parse(value)
  return Number.isNaN(time) ? `raw:${value}` : String(time)
}

// 면접 칸과 고른 시각을 합친다. 표의 칸 값과 고른 값이 같은 문자열이어야 선택 표시가 되므로,
// 고른 시각은 같은 시각의 면접 칸 문자열로 바꾸고 칸에 없는 시각만 새 칸으로 더한다
function mergeInterviewSlots(
  interviewSlots: readonly string[],
  selectedTimes: readonly string[],
): { slots: string[]; canonical: (time: string) => string } {
  const byInstant = new Map<string, string>()
  for (const value of [...interviewSlots, ...selectedTimes]) {
    const key = instantKey(value)
    if (!byInstant.has(key)) byInstant.set(key, value)
  }
  return {
    slots: [...byInstant.values()],
    canonical: (time) => byInstant.get(instantKey(time)) ?? time,
  }
}

function toUploadedFile(
  file: SubmittedAnswer["files"][number],
): UploadedApplicationFile {
  if (file.deleted) return { fileId: file.fileId, name: DELETED_FILE_NAME }
  return {
    fileId: file.fileId,
    name: file.fileName ?? UNNAMED_FILE_NAME,
    ...(file.fileUrl ? { url: file.fileUrl } : {}),
  }
}

// 문항 안에서 겹치지 않는 임시 선택지 id. 지워진 선택지(optionId null)를 목록 끝에 더할 때 쓴다
function createTemporaryOptionId(
  question: ApplyFormQuestion,
  usedIds: ReadonlySet<string>,
  index: number,
): string {
  let candidate = `deleted-option-${question.questionId}-${index}`
  while (usedIds.has(candidate)) candidate = `${candidate}-x`
  return candidate
}

// 문항 하나의 답과, 답을 반영한 문항(선택지 라벨과 지워진 선택지)을 만든다
function convertQuestion(
  question: ApplyFormQuestion,
  answer: SubmittedAnswer,
  canonicalTime: (time: string) => string,
): { question: ApplyFormQuestion; draft: ApplicationAnswerDraft } {
  const text = answer.text ?? ""
  const options = question.options.map((option) => ({ ...option }))
  const usedIds = new Set(options.map((option) => option.optionId))
  const optionIds: string[] = []
  const isChoice =
    question.type === "RADIO" ||
    question.type === "CHECKBOX" ||
    question.type === "DROPDOWN"
  // 지워진 선택지로 새로 더한 선택지와, 고른 선택지 중 기타가 있는지
  const addedOptions: typeof options = []
  let pickedOther = false

  answer.selectedOptions.forEach((selected, index) => {
    let target = selected.optionId
      ? options.find((option) => option.optionId === selected.optionId)
      : undefined
    if (target) {
      // 지금 선택지 이름이 바뀌었어도 답할 때의 이름으로 보여 준다
      target.content = selected.content
    } else {
      // 지워진 선택지. 지금 양식에 없으므로 목록 끝에 더해 고른 것으로 둔다
      const optionId =
        selected.optionId && !usedIds.has(selected.optionId)
          ? selected.optionId
          : createTemporaryOptionId(question, usedIds, index)
      target = {
        optionId,
        content: selected.content,
        orderNo: String(options.length),
        isOther: false,
      }
      options.push(target)
      addedOptions.push(target)
      usedIds.add(optionId)
    }
    // 기타 선택지는 직접 쓴 글을 함께 보여 준다
    if (isChoice && target.isOther) {
      pickedOther = true
      if (text) target.content = `${target.content}: ${text}`
    }
    optionIds.push(target.optionId)
  })

  // 지워진 선택지는 기타였는지 알 수 없다. 고른 기타가 없는데 직접 쓴 글이 있으면
  // 글이 사라지지 않게 새로 더한 첫 선택지에 붙인다
  const [firstAdded] = addedOptions
  if (isChoice && text && !pickedOther && firstAdded) {
    firstAdded.content = `${firstAdded.content}: ${text}`
  }

  const draft: ApplicationAnswerDraft = { text }
  if (optionIds.length > 0) draft.optionIds = optionIds
  if (answer.files.length > 0) draft.files = answer.files.map(toUploadedFile)
  if (answer.times.length > 0) draft.times = answer.times.map(canonicalTime)

  return { question: { ...question, options }, draft }
}

function convertSection(
  section: SubmittedSection,
  answers: ApplicationAnswerDrafts,
  canonicalTime: (time: string) => string,
): ApplyFormSection {
  const questions = section.questions.map((submitted) => {
    const { answer, ...question } = submitted
    const converted = convertQuestion(question, answer, canonicalTime)
    answers[question.questionId] = converted.draft
    return converted.question
  })
  return { ...section, questions } as ApplyFormSection
}

function sortedQuestions(section: ApplyFormSection): ApplyFormQuestion[] {
  return [...section.questions].sort(
    (a, b) => Number(a.orderNo) - Number(b.orderNo),
  )
}

// 제출한 답변 응답을 읽기 전용 화면이 쓰는 단계·답 모양으로 바꾼다.
// 단계 나누기는 지원하기와 같은 buildApplicationSteps를 쓰고, 그 함수가 그리지 않는 다른 파트(2지망) 섹션만 따로 잇는다
export function convertSubmittedAnswers(
  response: SubmittedAnswersResponse,
): SubmittedApplicationData {
  const { appliedTrack } = response
  const selectedTimes = response.sections.flatMap((section) =>
    section.questions.flatMap((question) => question.answer.times),
  )
  const { slots, canonical } = mergeInterviewSlots(
    response.interviewSlots,
    selectedTimes,
  )

  const answers: ApplicationAnswerDrafts = {}
  const sections = response.sections.map((section) =>
    convertSection(section, answers, canonical),
  )

  // 공통 섹션과 지원한 파트(1지망) 섹션으로 단계를 만든다
  const plan = buildApplicationSteps(sections, appliedTrack)
  const steps: SubmittedApplicationStep[] = plan.steps.map((step, index) => ({
    ...step,
    track: index === plan.trackStepIndex ? appliedTrack : null,
  }))

  // v1 지원서는 2지망 파트 섹션이 함께 올 수 있다. 파트마다 한 단계씩 지원한 파트 단계 바로 뒤에 둔다
  const otherParts = new Map<ChallengerTrack, ApplyFormSection[]>()
  for (const section of sections) {
    if (section.type !== "TRACK" || section.track === appliedTrack) continue
    otherParts.set(section.track, [
      ...(otherParts.get(section.track) ?? []),
      section,
    ])
  }
  const extraSteps = [...otherParts].map<SubmittedApplicationStep>(
    ([track, partSections]) => ({
      kind: "track",
      track,
      items: [...partSections]
        .sort((a, b) => Number(a.orderNo) - Number(b.orderNo))
        .flatMap(sortedQuestions)
        .map((question, index) => ({
          kind: "question" as const,
          question,
          number: formatQuestionNumber(index),
        })),
    }),
  )
  const insertAt =
    plan.trackStepIndex === null ? steps.length : plan.trackStepIndex + 1
  steps.splice(insertAt, 0, ...extraSteps)

  return {
    steps: steps.filter((step) => step.items.length > 0),
    interviewSlots: slots,
    answers,
  }
}
