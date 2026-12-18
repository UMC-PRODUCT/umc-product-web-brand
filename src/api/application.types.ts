import { type ChallengerTrack } from "./applicationForm.types"

// 지원서 제출 API 타입. 서버 POST /api/v2/recruiting/applications DTO 모양을 따른다.
// 값이 없는 필드는 빈 배열 대신 생략하거나 null로 보낸다(빈 배열은 COMMON-400)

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
}

// 화면에서 들고 있는 문항별 답. 제출할 때 `ApplicationAnswerRequest`로 바꾼다
export interface ApplicationAnswerDraft {
  // SHORT_TEXT, LONG_TEXT, PORTFOLIO 링크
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
