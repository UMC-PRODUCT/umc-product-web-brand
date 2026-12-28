import { type MyApplicationDetail } from "./myApplication.types"
import { MOCK_CLOSED_NOTICES, MOCK_OPEN_NOTICE } from "./notice.mock"
import { type NoticeDetail } from "./notice.types"

// VITE_API_MOCK=true일 때 쓰는 mock 데이터.
// 결과 네 가지와 공고 구성은 Figma 2210:338755 목록 시안 기준이다

const DAY_MS = 24 * 60 * 60 * 1000

const [REGULAR_NOTICE = MOCK_OPEN_NOTICE] = MOCK_CLOSED_NOTICES

const ADDITIONAL_NOTICE: NoticeDetail = {
  ...REGULAR_NOTICE,
  noticeId: "notice-additional-1",
  title: "한양대학교 ERICA UMC 11기 추가 모집",
  schoolLogoImageUrl: null,
  parts: ["pm", "design"],
}

// 시안의 "모집 마감 D-10"이 언제 열어도 보이도록 마감일만 오늘부터 10일 뒤로 둔다
function makeRecruitingNotice(now: number): NoticeDetail {
  return {
    ...ADDITIONAL_NOTICE,
    noticeId: "notice-additional-2",
    documentStartAt: new Date(now - 3 * DAY_MS).toISOString(),
    documentEndAt: new Date(now + 10 * DAY_MS).toISOString(),
    documentResultPublishedAt: new Date(now + 12 * DAY_MS).toISOString(),
    interviewStartAt: new Date(now + 14 * DAY_MS).toISOString(),
    interviewEndAt: new Date(now + 18 * DAY_MS).toISOString(),
    finalResultPublishedAt: new Date(now + 19 * DAY_MS).toISOString(),
  }
}

export function getMockMyApplications(
  now: number = Date.now(),
): MyApplicationDetail[] {
  return [
    {
      applicationId: "application-1",
      submittedAt: "2026-10-18T02:48:00+09:00",
      result: "passed",
      noticeStatus: "closed",
      part: "design",
      notice: REGULAR_NOTICE,
      interview: null,
    },
    {
      applicationId: "application-2",
      submittedAt: "2026-10-17T02:48:00+09:00",
      result: "document-passed",
      noticeStatus: "closed",
      part: "design",
      notice: ADDITIONAL_NOTICE,
      interview: {
        startAt: "2026-10-24T14:00:00+09:00",
        endAt: "2026-10-24T14:30:00+09:00",
        meetingUrl: "https://meet.google.com/12345",
        meetingDescription:
          "면접 시작 10분 전까지 링크로 접속해 주세요. 카메라와 마이크가 잘 작동하는지 미리 확인해 주세요.",
        contact: {
          name: "한양대학교 ERICA UMC 카카오톡 채널",
          url: "https://pf.kakao.com/",
        },
      },
    },
    {
      applicationId: "application-3",
      submittedAt: new Date(now - DAY_MS).toISOString(),
      result: "pending",
      noticeStatus: "open",
      part: "pm",
      notice: makeRecruitingNotice(now),
      interview: null,
    },
    {
      applicationId: "application-4",
      submittedAt: "2026-10-15T02:48:00+09:00",
      result: "failed",
      noticeStatus: "closed",
      part: "web-pe",
      notice: { ...REGULAR_NOTICE, schoolLogoImageUrl: null },
      interview: null,
    },
  ]
}
