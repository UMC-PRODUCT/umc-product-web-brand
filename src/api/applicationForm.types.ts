export type ChallengerTrack =
  | "PLAN"
  | "DESIGN"
  | "WEB_PRODUCT_ENGINEER"
  | "MOBILE_PRODUCT_ENGINEER"
  | "INFRA_PLUS"

export type RecruitingFormSectionType = "COMMON" | "TRACK"

export type QuestionType =
  | "SHORT_TEXT"
  | "LONG_TEXT"
  | "RADIO"
  | "CHECKBOX"
  | "DROPDOWN"
  | "SCHEDULE"
  | "FILE"
  | "PORTFOLIO"

export interface RecruitingApplicationFormV2Option {
  optionId: string
  content: string
  orderNo: string
  isOther: boolean
}

export interface RecruitingApplicationFormV2Question {
  questionId: string
  title: string
  description: string | null
  type: QuestionType
  required: boolean
  orderNo: string
  options: RecruitingApplicationFormV2Option[]
}

interface RecruitingApplicationFormV2SectionFields {
  sectionId: string
  title: string
  description: string | null
  orderNo: string
  questions: RecruitingApplicationFormV2Question[]
}

export interface RecruitingApplicationFormV2CommonSection
  extends RecruitingApplicationFormV2SectionFields {
  type: "COMMON"
  track: null
}

export interface RecruitingApplicationFormV2TrackSection
  extends RecruitingApplicationFormV2SectionFields {
  type: "TRACK"
  track: ChallengerTrack
}

export type RecruitingApplicationFormV2Section =
  | RecruitingApplicationFormV2CommonSection
  | RecruitingApplicationFormV2TrackSection

export interface RecruitingApplicationFormV2Response {
  noticeId: string
  sections: RecruitingApplicationFormV2Section[]
  interviewSlots: string[]
  serverTime: string
}
