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
