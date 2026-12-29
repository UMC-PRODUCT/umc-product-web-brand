import { type ChallengerTrack } from "./applicationForm.types"
import {
  type QuestionTemplate,
  type TemplateQuestion,
  type TemplateSection,
} from "./questionTemplate.types"

type QuestionInput = Pick<TemplateQuestion, "title" | "type"> &
  Partial<
    Pick<TemplateQuestion, "description" | "maxLength" | "hasTrackOptions">
  > & { options?: string[] }

const BASIC_QUESTIONS: QuestionInput[] = [
  { title: "이름", type: "SHORT_TEXT" },
  { title: "생년월일", type: "DATE" },
  { title: "성별", type: "RADIO", options: ["남성", "여성"] },
  {
    title: "연락처",
    type: "SHORT_TEXT",
    description:
      "1차 합격 및 이후 안내는 문자로 발송됩니다. 정확한 번호를 입력해 주세요.",
  },
  {
    title: "학번",
    type: "SHORT_TEXT",
    description: "2024123456 와 같이 모두 기재해 주세요. (24학번 X, 24 X)",
  },
  {
    title: "학과",
    type: "SHORT_TEXT",
    description: "복수 전공/ 부전공이 있다면 뒤에 추가로 작성해 주세요.",
  },
  {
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
  {
    title: "노션 (Notion) 사용 이메일",
    type: "SHORT_TEXT",
    description:
      "디스코드와 마찬가지로 노션 계정이 없는 경우 동아리 활동이 어려울 수 있습니다.\n합격하신 분들의 경우, 해당 이메일을 기준으로 노션 페이지에 초대해 드릴 예정이니 꼭 올바른 이메일을 기재해 주세요.",
  },
  {
    title: "디스코드 (Discord) 사용 이메일",
    type: "SHORT_TEXT",
    description:
      "UMC는 모든 활동을 디스코드에서 진행합니다. 따라서 디스코드 계정이 없는 경우 동아리 활동이 어려울 수 있다는 점 안내해 드립니다.\n합격하신 분들의 경우, 해당 이메일을 기준으로 디스코드 서버에 초대해 드릴 예정이니 꼭 올바른 이메일을 기재해 주세요.",
  },
]

const TRACK_CHOICE_QUESTIONS: QuestionInput[] = [
  {
    title: "희망 파트",
    type: "RADIO",
    options: ["PM", "Design", "Web PE", "Mobile PE"],
    hasTrackOptions: true,
  },
  {
    title: "위 파트를 선택한 이유는 무엇인가요?",
    type: "LONG_TEXT",
    description: "500자 내외로 작성해주세요.",
    maxLength: 500,
  },
  {
    title: "UMC에 지원한 동기가 무엇인가요?",
    type: "LONG_TEXT",
    description: "500자 내외로 작성해주세요.",
    maxLength: 500,
  },
  {
    title: "어려움을 겪고 극복해낸 과정을 사례와 함께 서술해주세요.",
    type: "LONG_TEXT",
    description:
      "700자 내외로 작성해주세요. 기술적인 어려움이 아니더라도 괜찮아요.",
    maxLength: 700,
  },
]

const EXPECTATION_QUESTION: QuestionInput = {
  title: "UMC를 통해 얻어가고 싶은 것과 기대하는 바를 서술해주세요.",
  type: "LONG_TEXT",
  description: "500자 내외로 작성해주세요.",
  maxLength: 500,
}

const PORTFOLIO_QUESTION: QuestionInput = {
  title:
    "본인을 표현할 수 있는 포트폴리오 또는 프로젝트 경험 관련 서류를 제출해 주세요.",
  type: "PORTFOLIO",
  description:
    "협업하면서 어려웠던 점과 극복한 방법, 협업을 어떻게 진행했는지, 해당 프로젝트를 진행한 이유, 프로젝트 내 나의 파트 등을 자세하게 서술해 주세요!\n앱 런칭 프로젝트를 진행함에 있어 협업은 필수이므로 소통, 적극성 등 다양한 역량이 중요합니다. 협업 경험이 없는 경우 자기소개서를 제출하셔도 괜찮습니다.\n\n• 하나의 PDF 파일로 병합 후 제출 부탁드립니다.\n• 최대 파일 크기는 10MB입니다.",
}

const PRODUCT_ENGINEER_QUESTIONS: QuestionInput[] = [
  {
    title: "코딩 경험 유무 & 개발 경험이 있는 언어를 알려주세요.",
    type: "SHORT_TEXT",
    description:
      "개발 경험이 있는 언어들을 쉼표로 구분하여 나열해 주세요! 없는 경우 없음으로 적어주세요.\nex) Java, C++",
  },
  { title: "본인의 깃허브 링크를 제출해주세요.", type: "SHORT_TEXT" },
  EXPECTATION_QUESTION,
  PORTFOLIO_QUESTION,
]

const TRACK_QUESTIONS: Array<[ChallengerTrack, QuestionInput[]]> = [
  [
    "PLAN",
    [
      {
        title:
          "실제로 개발하고 싶은 서비스가 있다면 어떤 서비스를 만들고 싶으신가요?",
        type: "LONG_TEXT",
        description:
          "500자 내외로 작성해주세요.\nUMC는 학기 중에 배운 것을 바탕으로 방학동안 팀을 구성하여 앱 런칭을 진행해요.",
        maxLength: 500,
      },
      EXPECTATION_QUESTION,
      PORTFOLIO_QUESTION,
    ],
  ],
  [
    "DESIGN",
    [
      {
        title: "디자인 경험 유무 & 다룰 수 있는 툴을 알려주세요.",
        type: "SHORT_TEXT",
        description:
          "다룰 수 있는 툴을 쉼표로 구분하여 나열해 주세요! 없는 경우 없음으로 적어주세요.\nex) figma, xd",
      },
      EXPECTATION_QUESTION,
      PORTFOLIO_QUESTION,
    ],
  ],
  ["WEB_PRODUCT_ENGINEER", PRODUCT_ENGINEER_QUESTIONS],
  ["MOBILE_PRODUCT_ENGINEER", PRODUCT_ENGINEER_QUESTIONS],
]

const INTERVIEW_QUESTIONS: QuestionInput[] = [
  {
    title: "스터디 리더를 희망하시나요?",
    type: "RADIO",
    description:
      "스터디 리더는 매주 진행되는 스터디를 이끄는 역할로, 사전 지식이 부족하더라도 열정과 책임감이 있다면 지원할 수 있어요.\n현재 응답은 지원 의사를 확인하기 위한 것으로, 추후 별도 모집을 통해 최종 선발할 예정이니 부담 없이 선택해 주세요.\n지원자가 부족할 경우 스터디원 중에서 선발될 수 있어요.",
    options: ["예", "아니요"],
  },
  {
    title: "서류 합격시, 가능한 면접 일정을 모두 선택해주세요.",
    type: "SCHEDULE",
    description:
      "마우스를 누른 상태로 드래그하면 원하는 시간대를 연속으로 선택할 수 있어요.",
  },
  {
    title: "UMC에서 사용할 닉네임을 적어주세요.",
    type: "SHORT_TEXT",
    description:
      "UMC에서 활동할 때는 이름 대신 닉네임으로 서로를 부르게 됩니다.\n4글자 이하의 부르기 쉽고 기억하기 좋은 닉네임이면 좋고, 다른 사람이 들었을 때 불편할 수 있는 단어는 피해주세요.",
  },
  {
    title: "제출하기 전 마지막으로 확인해주세요",
    type: "RADIO",
    description:
      "오기입으로 인한 불이익은 책임지지 않으며 제출 후 수정 및 중복 제출은 불가능해요. 마지막으로 한 번 더 확인 부탁드려요.",
    options: ["네 확인했습니다"],
  },
]

function toQuestions(
  sectionId: string,
  inputs: QuestionInput[],
): TemplateQuestion[] {
  return inputs.map(({ options = [], ...input }, index) => {
    const questionId = `${sectionId}-${index + 1}`
    return {
      description: "",
      ...input,
      questionId,
      required: true,
      author: "DEFAULT",
      options: options.map((content, optionIndex) => ({
        optionId: `${questionId}-${optionIndex + 1}`,
        content,
      })),
    }
  })
}

function createSections(): TemplateSection[] {
  return [
    {
      sectionId: "basic",
      type: "COMMON",
      title: "기본 정보",
      questions: toQuestions("basic", BASIC_QUESTIONS),
    },
    {
      sectionId: "track-choice",
      type: "COMMON",
      title: "지원 파트 선택",
      questions: toQuestions("track-choice", TRACK_CHOICE_QUESTIONS),
    },
    ...TRACK_QUESTIONS.map(
      ([track, inputs]): TemplateSection => ({
        sectionId: track,
        type: "TRACK",
        track,
        questions: toQuestions(track, inputs),
      }),
    ),
    {
      sectionId: "interview",
      type: "COMMON",
      title: "면접 가능일 조사",
      questions: toQuestions("interview", INTERVIEW_QUESTIONS),
    },
  ]
}

export function createMockQuestionTemplate(): QuestionTemplate {
  return {
    registered: true,
    updatedAt: "2026-07-03T17:48:00Z",
    sections: createSections(),
  }
}
