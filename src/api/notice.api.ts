import { MOCK_CLOSED_NOTICES, MOCK_OPEN_NOTICES } from "./notice.mock"
import { type ApplyStatus, type RecruitmentNotice } from "./notice.types"

// 지원자 모집 공고 조회·지원 가능 여부 확인 API가 아직 없어 mock으로 연결한다.
// 공고 API가 나오면 ENDPOINTS에 경로를 추가하고 이 파일의 함수만 실제 요청으로 바꾼다

function cloneNotice(notice: RecruitmentNotice): RecruitmentNotice {
  return {
    ...notice,
    parts: [...notice.parts],
    sections: notice.sections.map((section) => ({
      ...section,
      lines: [...section.lines],
    })),
    schedule: { ...notice.schedule },
  }
}

export async function getOpenNotices(): Promise<RecruitmentNotice[]> {
  return MOCK_OPEN_NOTICES.map(cloneNotice)
}

export async function getClosedNotices(): Promise<RecruitmentNotice[]> {
  return MOCK_CLOSED_NOTICES.map(cloneNotice)
}

export async function getApplyStatus(_noticeId: string): Promise<ApplyStatus> {
  return "available"
}
