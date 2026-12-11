import {
  type NoticePart,
  type NoticeSchedule,
  type NoticeSection,
  type RecruitmentNotice,
} from "./notice.types"

// 서버 모집 공고 API가 준비되기 전까지 쓰는 mock 데이터.
// 문구와 일정은 Figma 지원자 모집 공고 시안(2188:285879, 1766:279148) 기준이며, 본문 오타("관란" → "관련")만 교정했다

const DEFAULT_PARTS: NoticePart[] = ["pm", "design", "web-pe", "mobile-pe"]

const DEFAULT_SECTIONS: NoticeSection[] = [
  {
    title: "지원 방법",
    lines: [
      "프로젝트 목록에서 각 프로젝트 내용 확인 및 기획안 확인 후, 지원하면 됩니다.",
    ],
  },
  {
    title: "매칭 차수",
    lines: [
      "매칭은 총 3회 (1차, 2차, 3차)까지 진행되며, 각 차수에 반드시 지원할 필요는 없습니다.",
      "이전 차수에서 합격하지 못한 팀에 TO가 남아있다면, 다음 차수에 다시 지원하셔도 무관합니다.",
      "3차까지 팀이 매칭되지 못한 경우, TO가 남아있는 팀에 랜덤 배정됩니다.",
      "매칭에 관련 보다 자세한 사항은 중앙운영사무국 Project Guideline을 참고바랍니다.",
    ],
  },
  {
    title: "유의 사항",
    lines: [
      "지원서 제출 후에는 수정 및 철회가 불가하니, 신중히 작성 후 제출바랍니다.",
      "각 차수에는 한 건의 프로젝트에만 지원 가능합니다.",
      "중복 지원은 불가하며, 시스템 상의 버그 등으로 중복 지원이 확인되는 경우 먼저 등록한 지원서만 유효합니다.",
    ],
  },
]

const DEFAULT_SCHEDULE: NoticeSchedule = {
  documentStart: "2026-10-14T09:00:00+09:00",
  documentEnd: "2026-10-20T23:59:00+09:00",
  documentResult: "2026-10-22T14:00:00+09:00",
  interviewStart: "2026-10-24T09:00:00+09:00",
  interviewEnd: "2026-10-28T23:59:00+09:00",
  interviewResult: "2026-10-29T14:00:00+09:00",
}

export const MOCK_OPEN_NOTICES: readonly RecruitmentNotice[] = [
  {
    noticeId: "notice-open-1",
    title: "한양대학교 ERICA UMC 11기 정규 모집",
    parts: DEFAULT_PARTS,
    createdAt: "2026-10-10T09:00:00+09:00",
    sections: DEFAULT_SECTIONS,
    schedule: DEFAULT_SCHEDULE,
  },
]

export const MOCK_CLOSED_NOTICES: readonly RecruitmentNotice[] = [
  {
    noticeId: "notice-closed-1",
    title: "한양대학교 ERICA UMC 11기 정규 모집",
    parts: DEFAULT_PARTS,
    createdAt: "2026-10-10T09:00:00+09:00",
    sections: DEFAULT_SECTIONS,
    schedule: DEFAULT_SCHEDULE,
  },
  {
    noticeId: "notice-closed-2",
    title: "한양대학교 ERICA UMC 11기 추가 모집 1차",
    parts: DEFAULT_PARTS,
    createdAt: "2026-10-10T09:00:00+09:00",
    sections: DEFAULT_SECTIONS,
    schedule: DEFAULT_SCHEDULE,
  },
  {
    noticeId: "notice-closed-3",
    title: "한양대학교 ERICA UMC 11기 추가 모집 2차",
    parts: DEFAULT_PARTS,
    createdAt: "2026-10-10T09:00:00+09:00",
    sections: DEFAULT_SECTIONS,
    schedule: DEFAULT_SCHEDULE,
  },
]
