import {
  type AdminNoticeChapter,
  type AdminNoticeDetail,
  type AdminNoticeStatus,
  type AdminNoticeSummary,
} from "./adminNotice.types"

const MOCK_NOTICE_NOT_FOUND_MESSAGE = "모집 공고를 찾을 수 없어요."
const OPEN_START_AT = "2027-02-28T15:00:00Z"
const OPEN_END_AT = "2027-03-19T15:00:00Z"
const CLOSED_START_AT = "2027-01-31T15:00:00Z"
const CLOSED_END_AT = "2027-02-14T15:00:00Z"

interface MockNoticeInput {
  noticeId: string
  schoolId: string
  schoolName: string
  kind: "정규" | "추가"
  round?: number
  status: AdminNoticeStatus
}

function toSummary({
  noticeId,
  schoolId,
  schoolName,
  kind,
  round,
  status,
}: MockNoticeInput): AdminNoticeSummary {
  const isOpen = status === "OPEN"
  return {
    noticeId,
    schoolId,
    schoolName,
    title: `${schoolName} UMC 12기 ${kind} 모집`,
    round: round ?? null,
    status,
    startAt: isOpen ? OPEN_START_AT : CLOSED_START_AT,
    endAt: isOpen ? OPEN_END_AT : CLOSED_END_AT,
  }
}

const MOCK_CHAPTERS: {
  chapterId: string
  chapterName: string
  notices: MockNoticeInput[]
}[] = [
  {
    chapterId: "1",
    chapterName: "수달",
    notices: [
      {
        noticeId: "101",
        schoolId: "11",
        schoolName: "한국외국어대학교",
        kind: "정규",
        status: "OPEN",
      },
      {
        noticeId: "102",
        schoolId: "12",
        schoolName: "성신여자대학교",
        kind: "정규",
        status: "OPEN",
      },
      {
        noticeId: "103",
        schoolId: "13",
        schoolName: "중앙대학교",
        kind: "정규",
        status: "OPEN",
      },
      {
        noticeId: "104",
        schoolId: "14",
        schoolName: "숙명여자대학교",
        kind: "정규",
        status: "OPEN",
      },
    ],
  },
  {
    chapterId: "2",
    chapterName: "아홀로틀",
    notices: [
      {
        noticeId: "201",
        schoolId: "21",
        schoolName: "세종대학교",
        kind: "정규",
        status: "CLOSED",
      },
      {
        noticeId: "202",
        schoolId: "22",
        schoolName: "가톨릭대학교",
        kind: "정규",
        status: "OPEN",
      },
      {
        noticeId: "203",
        schoolId: "23",
        schoolName: "안양대학교",
        kind: "추가",
        round: 1,
        status: "OPEN",
      },
      {
        noticeId: "204",
        schoolId: "24",
        schoolName: "덕성여자대학교",
        kind: "정규",
        status: "OPEN",
      },
      {
        noticeId: "205",
        schoolId: "21",
        schoolName: "세종대학교",
        kind: "추가",
        round: 1,
        status: "OPEN",
      },
      {
        noticeId: "206",
        schoolId: "23",
        schoolName: "안양대학교",
        kind: "정규",
        status: "CLOSED",
      },
      {
        noticeId: "207",
        schoolId: "25",
        schoolName: "홍익대학교 서울캠",
        kind: "정규",
        status: "OPEN",
      },
    ],
  },
  { chapterId: "3", chapterName: "캥거루", notices: [] },
  { chapterId: "4", chapterName: "쿼카", notices: [] },
  { chapterId: "5", chapterName: "티라노", notices: [] },
]

function noticeContent(schoolName: string) {
  return [
    "안녕하세요. 전국 대학생 연합 IT 프로젝트 동아리 University MakeUs Challenge(UMC)입니다!",
    "UMC는 다양한 학교의 친구들과 네트워킹하고, 6개월 동안 실제로 동작하는 서비스를 만드는 것을 목표로 달립니다.",
    "",
    "UMC는 어떤 동아리인가요?",
    "UMC는 주입식 교육을 하는 학원이 아니라 프로젝트 동아리입니다.",
    "파트별 스터디와 QnA 채널로 서로의 지식을 나누며 함께 성장합니다.",
    "",
    "UMC에서는 어떤 활동을 하나요?",
    "활동 기간: 2027.03 ~ 2027.08 (약 6개월)",
    "MAKERs 스터디 과정(학기 중): 파트별 워크북과 스터디로 기본기를 쌓습니다.",
    "MASTERs 프로젝트 과정(방학 중): 팀을 이뤄 실제 서비스를 만들고 데모데이에서 발표합니다.",
    "",
    "모집 분야",
    "기획(Plan), 디자인(Design), 개발(Product Engineering)",
    "",
    "공통 지원 자격",
    `${schoolName} 재학생, 휴학생(졸업생 제외)`,
    "학기 중 10~12회 스터디에 적극 참여할 수 있는 사람",
    "방학 중 사이드 프로젝트에 최선을 다할 수 있는 사람",
  ].join("\n")
}

function detailTitle({ schoolName, kind, round }: MockNoticeInput) {
  return round
    ? `${schoolName} ${kind} 모집 ${round}차`
    : `${schoolName} ${kind} 모집`
}

export function createMockAdminNoticeChapters(): AdminNoticeChapter[] {
  return MOCK_CHAPTERS.map(({ chapterId, chapterName, notices }) => ({
    chapterId,
    chapterName,
    notices: notices.map(toSummary),
  }))
}

export function createMockAdminNoticeDetail(
  noticeId: string,
): AdminNoticeDetail {
  const notice = MOCK_CHAPTERS.flatMap(({ notices }) => notices).find(
    (item) => item.noticeId === noticeId,
  )
  if (!notice) throw new Error(MOCK_NOTICE_NOT_FOUND_MESSAGE)
  return {
    noticeId,
    title: detailTitle(notice),
    content: noticeContent(notice.schoolName),
  }
}

interface RemovedNotice {
  chapterId: string
  notice: AdminNoticeSummary
}

function rankNoticesByInitialOrder(chapters: AdminNoticeChapter[]) {
  return new Map(
    chapters
      .flatMap(({ notices }) => notices)
      .map(({ noticeId }, rank) => [noticeId, rank]),
  )
}

export function createMockAdminNoticeStore() {
  let chapters = createMockAdminNoticeChapters()
  const removedNotices = new Map<string, RemovedNotice>()
  const initialRank = rankNoticesByInitialOrder(chapters)
  const rankOf = (noticeId: string) =>
    initialRank.get(noticeId) ?? Number.POSITIVE_INFINITY

  const assertNoticeExists = (noticeId: string) => {
    const exists = chapters.some(({ notices }) =>
      notices.some((notice) => notice.noticeId === noticeId),
    )
    if (!exists) throw new Error(MOCK_NOTICE_NOT_FOUND_MESSAGE)
  }

  const setStatus = (noticeId: string, status: AdminNoticeStatus) => {
    assertNoticeExists(noticeId)
    chapters = chapters.map((chapter) => ({
      ...chapter,
      notices: chapter.notices.map((notice) =>
        notice.noticeId === noticeId ? { ...notice, status } : notice,
      ),
    }))
  }

  return {
    getChapters: (): AdminNoticeChapter[] => structuredClone(chapters),

    close: (noticeId: string) => setStatus(noticeId, "CLOSED"),

    reopen: (noticeId: string) => setStatus(noticeId, "OPEN"),

    remove: (noticeId: string) => {
      assertNoticeExists(noticeId)
      chapters = chapters.map((chapter) => {
        const index = chapter.notices.findIndex(
          (notice) => notice.noticeId === noticeId,
        )
        const notice = chapter.notices[index]
        if (!notice) return chapter
        removedNotices.set(noticeId, { chapterId: chapter.chapterId, notice })
        return {
          ...chapter,
          notices: chapter.notices.filter((_, i) => i !== index),
        }
      })
    },

    restore: (noticeId: string) => {
      const removed = removedNotices.get(noticeId)
      if (!removed) throw new Error(MOCK_NOTICE_NOT_FOUND_MESSAGE)
      removedNotices.delete(noticeId)
      const restoredRank = rankOf(noticeId)
      chapters = chapters.map((chapter) => {
        if (chapter.chapterId !== removed.chapterId) return chapter
        const nextIndex = chapter.notices.findIndex(
          (notice) => rankOf(notice.noticeId) > restoredRank,
        )
        const insertAt = nextIndex === -1 ? chapter.notices.length : nextIndex
        return {
          ...chapter,
          notices: chapter.notices.toSpliced(insertAt, 0, removed.notice),
        }
      })
    },
  }
}
