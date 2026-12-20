import { createMockApplyForm } from "./application.mock"
import { type ApplyFormQuestion } from "./application.types"
import { type ChallengerTrack } from "./applicationForm.types"
import { getMockMyApplications } from "./myApplication.mock"
import {
  type SubmittedAnswer,
  type SubmittedAnswersResponse,
  type SubmittedQuestion,
  type SubmittedSection,
} from "./myApplication.types"
import { type NoticePart } from "./notice.types"

// 제출한 답변 조회 API를 연결하기 전까지 쓰는 mock.
// getMockMyApplications()의 지원서와 이어지고, 문항은 지원하기 mock 양식의 공통 섹션과 지원한 파트 섹션이다.
// 답은 누가 봐도 예시인 값만 쓴다. 실제 개인정보처럼 보이는 값은 넣지 않는다.
// application-4는 예외 확인용이다: 지워진 선택지, 지워진 파일, 면접 칸에 없는 시각, 비워 둔 선택 문항

const PART_TO_TRACK: Record<NoticePart, ChallengerTrack> = {
  pm: "PLAN",
  design: "DESIGN",
  "web-pe": "WEB_PRODUCT_ENGINEER",
  "mobile-pe": "MOBILE_PRODUCT_ENGINEER",
}

const EXCEPTION_APPLICATION_ID = "application-4"
// application-4에서 비워 두는 선택 문항(스터디 리더 희망 여부)
const SKIPPED_QUESTION_ID = "701"
// application-4에서 선택지가 지워진 문항(성별)
const DELETED_OPTION_QUESTION_ID = "102"
// mock 면접 칸(9/5, 9/6)에 없는 시각
const OUTSIDE_SLOT = "2026-09-07T00:00:00Z"

const SHORT_TEXT_ANSWERS: Record<string, string> = {
  "101": "홍길동",
  "103": "010-0000-0000",
  "104": "2000000000",
  "105": "예시학과",
  "107": "example@example.com",
  "108": "example@example.com",
}
const EXAMPLE_TEXT = "예시 답변입니다. 실제 지원서의 내용이 아니에요."
const EXAMPLE_FILE_URL = "https://example.com/files/example.pdf"

function emptyAnswer(): SubmittedAnswer {
  return { text: null, selectedOptions: [], files: [], times: [] }
}

function pickOptions(
  question: ApplyFormQuestion,
  count: number,
): SubmittedAnswer["selectedOptions"] {
  return question.options
    .slice(0, count)
    .map(({ optionId, content }) => ({ optionId, content }))
}

function answerFor(
  question: ApplyFormQuestion,
  applicationId: string,
  interviewSlots: readonly string[],
): SubmittedAnswer {
  const isException = applicationId === EXCEPTION_APPLICATION_ID

  switch (question.type) {
    case "SHORT_TEXT":
      return {
        ...emptyAnswer(),
        text: SHORT_TEXT_ANSWERS[question.questionId] ?? EXAMPLE_TEXT,
      }
    case "LONG_TEXT":
      return { ...emptyAnswer(), text: EXAMPLE_TEXT }
    case "DATE":
      return { ...emptyAnswer(), text: "2000-01-01" }
    case "RADIO":
    case "DROPDOWN":
    case "CHECKBOX": {
      if (isException && question.questionId === SKIPPED_QUESTION_ID) {
        return emptyAnswer()
      }
      if (isException && question.questionId === DELETED_OPTION_QUESTION_ID) {
        return {
          ...emptyAnswer(),
          selectedOptions: [{ optionId: null, content: "지워진 선택지 예시" }],
        }
      }
      return {
        ...emptyAnswer(),
        selectedOptions: pickOptions(
          question,
          question.type === "CHECKBOX" ? 2 : 1,
        ),
      }
    }
    case "SCHEDULE": {
      // 같은 날 연속 칸과 다음 날 몇 칸
      const times = [
        ...interviewSlots.slice(2, 6),
        ...interviewSlots.slice(30, 33),
      ]
      return {
        ...emptyAnswer(),
        times: isException ? [...times, OUTSIDE_SLOT] : times,
      }
    }
    case "FILE":
    case "PORTFOLIO": {
      if (question.type === "PORTFOLIO" && applicationId === "application-2") {
        return { ...emptyAnswer(), text: "https://example.com/portfolio" }
      }
      return {
        ...emptyAnswer(),
        files: [
          isException
            ? {
                fileId: "file-deleted",
                fileName: "example-deleted.pdf",
                fileUrl: null,
                deleted: true,
              }
            : {
                fileId: `file-${question.questionId}`,
                fileName: "example.pdf",
                fileUrl: EXAMPLE_FILE_URL,
                deleted: false,
              },
        ],
      }
    }
  }
}

export function getMockSubmittedAnswers(
  applicationId: string,
): SubmittedAnswersResponse | null {
  const application = getMockMyApplications().find(
    (item) => item.applicationId === applicationId,
  )
  if (!application) return null

  const appliedTrack = PART_TO_TRACK[application.part]
  const { notice } = application
  const form = createMockApplyForm(notice.noticeId)

  const sections = form.sections
    .filter(
      (section) => section.type === "COMMON" || section.track === appliedTrack,
    )
    .map((section): SubmittedSection => {
      const questions = section.questions.map(
        (question): SubmittedQuestion => ({
          ...question,
          // 선택 문항을 비워 두는 경우를 만들려고 이 문항만 선택으로 바꾼다
          required:
            applicationId === EXCEPTION_APPLICATION_ID &&
            question.questionId === SKIPPED_QUESTION_ID
              ? false
              : question.required,
          answer: answerFor(question, applicationId, form.interviewSlots),
        }),
      )
      return { ...section, questions }
    })

  return {
    applicationId,
    noticeId: notice.noticeId,
    noticeTitle: notice.title,
    schoolName: notice.schoolName ?? null,
    schoolLogoImageUrl: notice.schoolLogoImageUrl,
    appliedTrack,
    submittedAt: application.submittedAt,
    interviewSlots: form.interviewSlots,
    sections,
  }
}
