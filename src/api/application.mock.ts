import {
  type ApplyFormQuestion,
  type ApplyFormResponse,
  type ApplyFormSection,
  type ApplyQuestionType,
  type SubmitApplicationRequest,
  type SubmitApplicationResponse,
  type UploadedApplicationFile,
} from "./application.types"
import { createMockApplicationForm } from "./applicationForm.mock"
import { type ChallengerTrack } from "./applicationForm.types"

// 서버 지원서 제출·파일 업로드 API 연결 전까지 쓰는 mock. 개인정보나 실제 파일은 다루지 않는다
const MOCK_DELAY_MS = 600

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function submitMockApplication(
  request: SubmitApplicationRequest,
): Promise<SubmitApplicationResponse> {
  await wait(MOCK_DELAY_MS)
  return {
    applicationId: "mock-application-1",
    applicationState: "SUBMITTED",
    appliedTrack: request.firstChoice,
  }
}

let mockFileSequence = 0

export async function uploadMockPortfolioFile(
  file: File,
): Promise<UploadedApplicationFile> {
  await wait(MOCK_DELAY_MS)
  mockFileSequence += 1
  return { fileId: `mock-file-${mockFileSequence}`, name: file.name }
}

// 지원하기 화면용 mock 양식. 시안의 4단계(기본 문항, 공통 문항, 파트 문항, 활동 관련 문항) 구성을 따른다.
// 생년월일은 서버에 날짜 문항 유형이 없어 임시 유형 "DATE"로 둔다. 희망 파트는 문항이 아니라 화면이 단계에 끼워 넣는다.
// 면접 일정은 #257 mock의 슬롯을 그대로 쓴다. 개인정보는 담지 않는다
interface ApplyQuestionInput {
  questionId: string
  title: string
  type: ApplyQuestionType
  description?: string
  options?: string[]
  maxLength?: number
}

// 시안의 문항은 모두 필수다
function toApplyQuestions(inputs: ApplyQuestionInput[]): ApplyFormQuestion[] {
  return inputs.map((input, index) => ({
    questionId: input.questionId,
    title: input.title,
    description: input.description ?? null,
    type: input.type,
    required: true,
    ...(input.maxLength === undefined ? {} : { maxLength: input.maxLength }),
    orderNo: String(index),
    options: (input.options ?? []).map((content, optionIndex) => ({
      optionId: `${input.questionId}${optionIndex + 1}`,
      content,
      orderNo: String(optionIndex),
      isOther: false,
    })),
  }))
}

const BASIC_QUESTIONS: ApplyQuestionInput[] = [
  { questionId: "101", title: "이름", type: "SHORT_TEXT" },
  // 기존 문항 id(101~108)를 건드리지 않으려고 새 id 109를 쓴다. 화면 순서는 배열 순서를 따른다
  { questionId: "109", title: "생년월일", type: "DATE" },
  {
    questionId: "102",
    title: "성별",
    type: "RADIO",
    options: ["남성", "여성"],
  },
  {
    questionId: "103",
    title: "연락처",
    type: "SHORT_TEXT",
    description:
      "1차 합격 및 이후 안내는 문자로 발송됩니다. 정확한 번호를 입력해 주세요.",
  },
  {
    questionId: "104",
    title: "학번",
    type: "SHORT_TEXT",
    description: "2024123456 와 같이 모두 기재해 주세요. (24학번 X, 24 X)",
  },
  {
    questionId: "105",
    title: "학과",
    type: "SHORT_TEXT",
    description: "복수 전공/ 부전공이 있다면 뒤에 추가로 작성해 주세요.",
  },
  {
    questionId: "106",
    title: "학년",
    type: "RADIO",
    description:
      "EX) 2학년을 마치고 휴학한 경우 2학년 휴학중으로 체크해 주세요.",
    options: [
      "1학년 재학중",
      "1학년 휴학중",
      "2학년 재학중",
      "2학년 휴학중",
      "3학년 재학중",
      "3학년 휴학중",
      "4학년 재학중",
      "4학년 휴학중",
      "졸업 유예중",
    ],
  },
  { questionId: "107", title: "노션 (Notion) 사용 이메일", type: "SHORT_TEXT" },
  {
    questionId: "108",
    title: "디스코드 (Discord) 사용 이메일",
    type: "SHORT_TEXT",
  },
]

const COMMON_QUESTIONS: ApplyQuestionInput[] = [
  {
    questionId: "201",
    title: "위 파트를 선택한 이유는 무엇인가요?",
    type: "LONG_TEXT",
    description: "500자 내외로 작성해주세요.",
    maxLength: 500,
  },
  {
    questionId: "202",
    title: "UMC에 지원한 동기가 무엇인가요?",
    type: "LONG_TEXT",
    description: "500자 내외로 작성해주세요.",
    maxLength: 500,
  },
  {
    questionId: "203",
    title: "어려움을 겪고 극복해낸 과정을 사례와 함께 서술해주세요.",
    type: "LONG_TEXT",
    description:
      "700자 내외로 작성해주세요. 기술적인 어려움이 아니더라도 괜찮아요.",
    maxLength: 700,
  },
]

// 파트 문항. 문구는 Figma 파트별 지원 문항 시안(PM, Design, Web PE)을 그대로 옮겼다.
// 시안의 마지막 마침표는 PM·Design에만 빠져 있어 모든 파트에 찍는다. 번호는 시안 Design의 "04" 오타 대신 03으로 한다.
// 시안의 설명에는 일부 글자(없음)가 굵게 되어 있지만 설명은 일반 글자로만 둔다
type TrackQuestionInput = Omit<ApplyQuestionInput, "questionId">

const EXPECT_QUESTION: TrackQuestionInput = {
  title: "UMC를 통해 얻어가고 싶은 것과 기대하는 바를 서술해주세요.",
  type: "LONG_TEXT",
  description: "500자 내외로 작성해주세요.",
  maxLength: 500,
}

const PORTFOLIO_QUESTION: TrackQuestionInput = {
  title:
    "본인을 표현할 수 있는 포트폴리오 또는 프로젝트 경험 관련 서류를 제출해 주세요.",
  type: "PORTFOLIO",
  description:
    "협업하면서 어려웠던 점과 극복한 방법, 협업을 어떻게 진행했는지, 해당 프로젝트를 진행한 이유, 프로젝트 내 나의 파트 등을 자세하게 서술해 주세요\n앱 런칭 프로젝트를 진행함에 있어 협업은 필수이므로 소통, 적극성 등 다양한 역량이 중요합니다. 협업 경험이 없는 경우 자기소개서를 제출하셔도 괜찮습니다.\n\n• 하나의 PDF 파일로 병합 후 제출 부탁드립니다.\n• 최대 파일 크기는 10MB입니다.",
}

// Web PE와 Mobile PE는 문항이 같다
const PRODUCT_ENGINEER_QUESTIONS: TrackQuestionInput[] = [
  {
    title: "코딩 경험 유무 & 개발 경험이 있는 언어를 알려주세요.",
    type: "SHORT_TEXT",
    description:
      "개발 경험이 있는 언어들을 쉼표로 구분하여 나열해 주세요! 없는 경우 없음으로 적어주세요.\nex) Java, C++",
  },
  { title: "본인의 깃허브 링크를 제출해주세요.", type: "SHORT_TEXT" },
  EXPECT_QUESTION,
  PORTFOLIO_QUESTION,
]

type ApplyTrack = Extract<
  ChallengerTrack,
  "PLAN" | "DESIGN" | "WEB_PRODUCT_ENGINEER" | "MOBILE_PRODUCT_ENGINEER"
>

const TRACK_QUESTIONS: Record<ApplyTrack, TrackQuestionInput[]> = {
  PLAN: [
    {
      title:
        "실제로 개발하고 싶은 서비스가 있다면 어떤 서비스를 만들고 싶으신가요?",
      type: "LONG_TEXT",
      description:
        "500자 내외로 작성해주세요.\nUMC는 학기 중에 배운 것을 바탕으로 방학동안 팀을 구성하여 앱 런칭을 진행해요.",
      maxLength: 500,
    },
    EXPECT_QUESTION,
    PORTFOLIO_QUESTION,
  ],
  DESIGN: [
    {
      title: "디자인 경험 유무 & 다룰 수 있는 툴을 알려주세요.",
      type: "SHORT_TEXT",
      description:
        "다룰 수 있는 툴을 쉼표로 구분하여 나열해 주세요! 없는 경우 없음으로 적어주세요.\nex) figma, xd",
    },
    EXPECT_QUESTION,
    PORTFOLIO_QUESTION,
  ],
  WEB_PRODUCT_ENGINEER: PRODUCT_ENGINEER_QUESTIONS,
  MOBILE_PRODUCT_ENGINEER: PRODUCT_ENGINEER_QUESTIONS,
}

const APPLY_TRACKS = [
  "PLAN",
  "DESIGN",
  "WEB_PRODUCT_ENGINEER",
  "MOBILE_PRODUCT_ENGINEER",
] as const satisfies readonly ApplyTrack[]

// 문항 id는 양식 전체에서 겹치면 안 되므로 파트마다 100번대를 따로 쓴다 (301~, 401~, ...)
function createApplyTrackSections(): ApplyFormSection[] {
  return APPLY_TRACKS.map((track, index) => {
    const base = 300 + index * 100
    return {
      sectionId: String(3 + index),
      type: "TRACK",
      track,
      title: "파트 문항",
      description: null,
      orderNo: String(2 + index),
      questions: toApplyQuestions(
        TRACK_QUESTIONS[track].map((input, questionIndex) => ({
          ...input,
          questionId: String(base + questionIndex + 1),
        })),
      ),
    }
  })
}

const ACTIVITY_QUESTIONS: ApplyQuestionInput[] = [
  {
    questionId: "701",
    title: "스터디 리더를 희망하시나요?",
    type: "RADIO",
    description:
      "스터디 리더는 매주 진행되는 스터디를 이끄는 역할로, 사전 지식이 부족하더라도 열정과 책임감이 있다면 지원할 수 있어요.",
    options: ["예", "아니요"],
  },
  {
    questionId: "702",
    title: "서류 합격시, 가능한 면접 일정을 모두 선택해주세요.",
    type: "SCHEDULE",
    description:
      "마우스를 누른 상태로 드래그하면 원하는 시간대를 연속으로 선택할 수 있어요.",
  },
  {
    questionId: "703",
    title: "제출하기 전 마지막으로 확인해주세요",
    type: "RADIO",
    description:
      "오기입으로 인한 불이익은 책임지지 않으며 제출 후 수정 및 중복 제출은 불가능해요. 마지막으로 한 번 더 확인 해주세요.",
    options: ["확인했습니다"],
  },
]

export function createMockApplyForm(noticeId: string): ApplyFormResponse {
  return {
    noticeId,
    sections: [
      {
        sectionId: "1",
        type: "COMMON",
        track: null,
        title: "기본 문항",
        description: null,
        orderNo: "0",
        questions: toApplyQuestions(BASIC_QUESTIONS),
      },
      {
        sectionId: "2",
        type: "COMMON",
        track: null,
        title: "공통 문항",
        description: null,
        orderNo: "1",
        questions: toApplyQuestions(COMMON_QUESTIONS),
      },
      ...createApplyTrackSections(),
      {
        sectionId: "7",
        type: "COMMON",
        track: null,
        title: "활동 관련 문항",
        description: null,
        orderNo: "6",
        questions: toApplyQuestions(ACTIVITY_QUESTIONS),
      },
    ],
    interviewSlots: createMockApplicationForm(noticeId).interviewSlots,
    serverTime: new Date().toISOString(),
  }
}
