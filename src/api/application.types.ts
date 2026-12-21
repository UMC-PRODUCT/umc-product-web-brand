import {
  type ChallengerTrack,
  type QuestionType,
  type RecruitingApplicationFormV2CommonSection,
  type RecruitingApplicationFormV2Question,
  type RecruitingApplicationFormV2Response,
  type RecruitingApplicationFormV2TrackSection,
} from "./applicationForm.types"

// 지원서 제출 API 타입. 서버 POST /api/v2/recruiting/applications DTO 모양을 따른다.
// 값이 없는 필드는 빈 배열 대신 생략하거나 null로 보낸다(빈 배열은 COMMON-400)

// 지원하기 화면이 받는 양식 타입. #257의 서버 양식 타입에 날짜 문항 유형을 더해 넓힌다.
// 서버 enum에는 아직 날짜 유형이 없어 임시 이름 "DATE"를 쓴다.
// TODO: 서버에서 날짜 문항 유형 이름이 정해지면 그 이름으로 바꾸고 이 타입들을 #257 타입으로 합친다.
// #257 응답(`RecruitingApplicationFormV2Response`)은 그대로 이 타입에 대입할 수 있다
export type ApplyQuestionType = QuestionType | "DATE"

export type ApplyFormQuestion = Omit<
  RecruitingApplicationFormV2Question,
  "type"
> & {
  type: ApplyQuestionType
  // 장문 문항의 최대 글자 수. 입력 칸에 "0/500"으로 보여 주고 그 이상은 입력되지 않는다.
  // TODO: 서버 양식 응답에 최대 글자 수 필드가 있을지, 이름이 무엇일지 정해지지 않아 임시로 둔다.
  // 확정되면 필드 이름을 맞추고 #257 타입으로 합친다. 안내 문구(description)에서 숫자를 읽어 오지 않는다
  maxLength?: number
}

type WithApplyQuestions<Section extends { questions: unknown }> = Omit<
  Section,
  "questions"
> & { questions: ApplyFormQuestion[] }

export type ApplyFormSection =
  | WithApplyQuestions<RecruitingApplicationFormV2CommonSection>
  | WithApplyQuestions<RecruitingApplicationFormV2TrackSection>

export type ApplyFormResponse = Omit<
  RecruitingApplicationFormV2Response,
  "sections"
> & { sections: ApplyFormSection[] }

export interface ApplicationAnswerRequest {
  questionId: string
  textValue?: string | null
  selectedOptionIds?: string[] | null
  fileIds?: string[] | null
  // 면접 가능 일정: 고른 30분 칸의 시작 시각(Instant 문자열)
  times?: string[] | null
}

export interface SubmitApplicationRequest {
  noticeId: string
  firstChoice: ChallengerTrack
  answers: ApplicationAnswerRequest[]
}

// 응답 본문이 확정되지 않아 지원서 id만 둔다
export interface SubmitApplicationResponse {
  applicationId: string
}

// 업로드한 파일. 포트폴리오·파일 문항의 `fileIds`로 보낸다
export interface UploadedApplicationFile {
  fileId: string
  name: string
  // 제출한 답변을 볼 때만 있다. 있으면 이름을 눌러 파일을 연다
  url?: string
}

// 화면에서 들고 있는 문항별 답. 제출할 때 `ApplicationAnswerRequest`로 바꾼다
export interface ApplicationAnswerDraft {
  // SHORT_TEXT, LONG_TEXT, PORTFOLIO 링크, DATE(YYYY-MM-DD)
  text?: string
  // RADIO, CHECKBOX, DROPDOWN
  optionIds?: string[]
  // SCHEDULE
  times?: string[]
  // FILE, PORTFOLIO 첨부
  files?: UploadedApplicationFile[]
}

// questionId → 답
export type ApplicationAnswerDrafts = Record<string, ApplicationAnswerDraft>
