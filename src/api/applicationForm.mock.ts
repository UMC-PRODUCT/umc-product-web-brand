import {
  type ChallengerTrack,
  type QuestionType,
  type RecruitingApplicationFormV2Option,
  type RecruitingApplicationFormV2Question,
  type RecruitingApplicationFormV2Response,
  type RecruitingApplicationFormV2Section,
} from "./applicationForm.types"

const MOCK_INTERVIEW_DATES = ["2026-09-05", "2026-09-06"] as const
const INTERVIEW_FIRST_SLOT_HOUR_KST = 9
const INTERVIEW_END_HOUR_KST = 20
const INTERVIEW_SLOT_MINUTES = 30
const KST_OFFSET_HOURS = 9

interface MockQuestionInput {
  questionId: string
  title: string
  type: QuestionType
  description?: string
  required?: boolean
  options?: { content: string; isOther?: boolean }[]
}

function toMockOptions(
  questionId: string,
  options: NonNullable<MockQuestionInput["options"]>,
): RecruitingApplicationFormV2Option[] {
  return options.map(({ content, isOther = false }, index) => ({
    optionId: `${questionId}${index + 1}`,
    content,
    orderNo: String(index),
    isOther,
  }))
}

function toMockQuestions(
  inputs: MockQuestionInput[],
): RecruitingApplicationFormV2Question[] {
  return inputs.map((input, index) => ({
    questionId: input.questionId,
    title: input.title,
    description: input.description ?? null,
    type: input.type,
    required: input.required ?? false,
    orderNo: String(index),
    options: toMockOptions(input.questionId, input.options ?? []),
  }))
}

const COMMON_QUESTIONS: MockQuestionInput[] = [
  { questionId: "101", title: "이름", type: "SHORT_TEXT", required: true },
  {
    questionId: "102",
    title: "성별",
    type: "RADIO",
    options: [{ content: "남성" }, { content: "여성" }],
  },
  {
    questionId: "103",
    title: "지원 동기",
    type: "LONG_TEXT",
    description: "UMC에 지원한 이유를 500자 이내로 적어 주세요.",
    required: true,
  },
  {
    questionId: "104",
    title: "관심 있는 분야",
    type: "CHECKBOX",
    options: [
      { content: "서비스 기획" },
      { content: "UX 리서치" },
      { content: "데이터 분석" },
      { content: "기타", isOther: true },
    ],
  },
  {
    questionId: "105",
    title: "활동 지역",
    type: "DROPDOWN",
    options: [
      { content: "서울" },
      { content: "경기" },
      { content: "인천" },
      { content: "기타", isOther: true },
    ],
  },
  {
    questionId: "106",
    title: "면접 가능 시간",
    type: "SCHEDULE",
    description: "면접에 참석할 수 있는 시간을 모두 골라 주세요.",
    required: true,
  },
  {
    questionId: "107",
    title: "포트폴리오",
    type: "PORTFOLIO",
    description: "링크를 입력하거나 파일을 첨부하세요.",
  },
  {
    questionId: "108",
    title: "자기소개서",
    type: "FILE",
    description: "200MB 이하의 PDF 파일만 올릴 수 있어요.",
  },
]

const TRACK_SECTIONS: {
  sectionId: string
  track: ChallengerTrack
  label: string
}[] = [
  { sectionId: "2", track: "PLAN", label: "PM" },
  { sectionId: "3", track: "DESIGN", label: "Design" },
  { sectionId: "4", track: "WEB_PRODUCT_ENGINEER", label: "Web PE" },
  { sectionId: "5", track: "MOBILE_PRODUCT_ENGINEER", label: "Mobile PE" },
]

function createTrackSections(): RecruitingApplicationFormV2Section[] {
  return TRACK_SECTIONS.map(({ sectionId, track, label }, index) => ({
    sectionId,
    type: "TRACK",
    track,
    title: `${label} 파트 문항`,
    description: null,
    orderNo: String(index + 1),
    questions: toMockQuestions([
      {
        questionId: `${sectionId}01`,
        title: `${label} 파트에서 해 보고 싶은 일을 적어 주세요.`,
        type: "LONG_TEXT",
        required: true,
      },
    ]),
  }))
}

function createInterviewSlots(): string[] {
  const slotsPerDay =
    ((INTERVIEW_END_HOUR_KST - INTERVIEW_FIRST_SLOT_HOUR_KST) * 60) /
    INTERVIEW_SLOT_MINUTES
  return MOCK_INTERVIEW_DATES.flatMap((date) => {
    const [year = 0, month = 1, day = 1] = date.split("-").map(Number)
    return Array.from({ length: slotsPerDay }, (_, index) => {
      const utcMs = Date.UTC(
        year,
        month - 1,
        day,
        INTERVIEW_FIRST_SLOT_HOUR_KST - KST_OFFSET_HOURS,
        index * INTERVIEW_SLOT_MINUTES,
      )
      return new Date(utcMs).toISOString().replace(".000Z", "Z")
    })
  })
}

export function createMockApplicationForm(
  noticeId: string,
  now: Date = new Date(),
): RecruitingApplicationFormV2Response {
  return {
    noticeId,
    sections: [
      {
        sectionId: "1",
        type: "COMMON",
        track: null,
        title: "공통 문항",
        description: null,
        orderNo: "0",
        questions: toMockQuestions(COMMON_QUESTIONS),
      },
      ...createTrackSections(),
    ],
    interviewSlots: createInterviewSlots(),
    serverTime: now.toISOString(),
  }
}
