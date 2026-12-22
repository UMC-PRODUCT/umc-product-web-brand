import { type ApplyFormQuestion } from "./application.types"
import {
  type ChallengerTrack,
  type RecruitingApplicationFormV2CommonSection,
  type RecruitingApplicationFormV2TrackSection,
} from "./applicationForm.types"
import {
  type NoticeDetail,
  type NoticePart,
  type NoticeSummary,
} from "./notice.types"

// 지원자 본인의 지원 내역 타입. 런타임 코드를 두지 않는다.
// 서버 조회 API의 응답 모양을 확인하지 못해 화면에 필요한 값만 정했다. API를 연결할 때 필드 이름을 맞춘다

// pending: 발표 전, document-passed: 서류 합격, passed: 최종 합격, failed: 불합격
export type ApplicationResult =
  | "pending"
  | "document-passed"
  | "passed"
  | "failed"

export interface InterviewGuide {
  startAt: string
  endAt: string
  meetingUrl: string
  // 링크 아래에 붙는 참여 방법 설명. 서버 필드를 확인하지 못한 임시 값이고, 없으면 null이다
  meetingDescription: string | null
  // 학교 문의 채널. 등록하지 않은 학교는 null이다
  contact: { name: string; url: string } | null
}

export interface MyApplicationSummary {
  applicationId: string
  // 시안의 결과 옆 시각. 발표 전에도 값이 있어 제출한 시각으로 본다
  submittedAt: string
  result: ApplicationResult
  notice: NoticeSummary
  // 면접 일정이 정해지지 않았으면 null
  interview: InterviewGuide | null
}

export interface MyApplicationDetail extends MyApplicationSummary {
  // 지원한 파트
  part: NoticePart
  notice: NoticeDetail
}

// 제출한 답변 조회 응답 타입. 서버 GET /api/v2/recruiting/applications/{applicationId}/answers
// (RECRUITING-APPLICATION-205) 응답 모양을 따른다. id는 다른 타입처럼 문자열이다.
// 문항 타입은 지원하기 양식(ApplyFormQuestion)을 쓴다. DATE 유형과 maxLength는 서버 응답에 아직 없는 임시 값이다

export interface SubmittedAnswerOption {
  // 제출 뒤 지워진 선택지는 null
  optionId: string | null
  // 답할 때의 선택지 내용
  content: string
}

export interface SubmittedAnswerFile {
  fileId: string
  fileName: string | null
  // 60분 동안 쓸 수 있는 주소. 지워진 파일은 null일 수 있다
  fileUrl: string | null
  deleted: boolean
}

export interface SubmittedAnswer {
  text: string | null
  selectedOptions: SubmittedAnswerOption[]
  files: SubmittedAnswerFile[]
  // 고른 면접 칸의 시작 시각(Instant 문자열)
  times: string[]
}

export type SubmittedQuestion = ApplyFormQuestion & {
  answer: SubmittedAnswer
}

type WithSubmittedQuestions<Section extends { questions: unknown }> = Omit<
  Section,
  "questions"
> & { questions: SubmittedQuestion[] }

export type SubmittedSection =
  | WithSubmittedQuestions<RecruitingApplicationFormV2CommonSection>
  | WithSubmittedQuestions<RecruitingApplicationFormV2TrackSection>

export interface SubmittedAnswersResponse {
  applicationId: string
  noticeId: string
  noticeTitle: string
  schoolName: string | null
  schoolLogoImageUrl: string | null
  // 지원한 파트(1지망)
  appliedTrack: ChallengerTrack
  submittedAt: string | null
  // 면접 칸의 시작 시각
  interviewSlots: string[]
  // 공통 섹션과 지원한 파트의 섹션
  sections: SubmittedSection[]
}
