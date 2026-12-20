import chungangLogo from "@/assets/landing/universities/chungang.webp"
import hanyangEricaLogo from "@/assets/landing/universities/hanyang-erica.webp"
import hongikLogo from "@/assets/landing/universities/hongik.webp"

import {
  type NoticeDetail,
  type NoticePart,
  type NoticeSection,
  type NoticeStatus,
  type NoticeSummary,
  type PublicNoticePage,
} from "./notice.types"

// 서버 모집 공고 API를 연결하기 전까지 쓰는 mock 데이터.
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

const DEFAULT_PERIOD = {
  documentStartAt: "2026-10-14T09:00:00+09:00",
  documentEndAt: "2026-10-20T23:59:00+09:00",
}

function makeDetail(noticeId: string, title: string): NoticeDetail {
  return {
    noticeId,
    title,
    schoolName: "한양대학교 ERICA",
    schoolLogoImageUrl: hanyangEricaLogo,
    parts: DEFAULT_PARTS,
    createdAt: "2026-10-10T09:00:00+09:00",
    sections: DEFAULT_SECTIONS,
    ...DEFAULT_PERIOD,
    documentResultPublishedAt: "2026-10-22T14:00:00+09:00",
    interviewStartAt: "2026-10-24T09:00:00+09:00",
    interviewEndAt: "2026-10-28T23:59:00+09:00",
    finalResultPublishedAt: "2026-10-29T14:00:00+09:00",
  }
}

// 로그인한 지원자의 학교 공고
export const MOCK_OPEN_NOTICE: NoticeDetail = makeDetail(
  "notice-open-1",
  "한양대학교 ERICA UMC 11기 정규 모집",
)

export const MOCK_CLOSED_NOTICES: readonly NoticeDetail[] = [
  makeDetail("notice-closed-1", "한양대학교 ERICA UMC 11기 정규 모집"),
  makeDetail("notice-closed-2", "한양대학교 ERICA UMC 11기 추가 모집 1차"),
  makeDetail("notice-closed-3", "한양대학교 ERICA UMC 11기 추가 모집 2차"),
]

// 비로그인 목록의 학교. 앞 6개는 Figma 2599:146806 첫 페이지의 학교와 로고 유무다
const PUBLIC_SCHOOLS: readonly { name: string; logo: string | null }[] = [
  { name: "가천대", logo: null },
  { name: "성신여자대학교", logo: null },
  { name: "숙명여자대학교", logo: null },
  { name: "중앙대학교", logo: chungangLogo },
  { name: "홍익대학교 서울캠", logo: hongikLogo },
  { name: "한양대학교 ERICA", logo: hanyangEricaLogo },
  { name: "동국대학교", logo: null },
  { name: "덕성여자대학교", logo: null },
  { name: "상명대학교", logo: null },
  { name: "서경대학교", logo: null },
  { name: "숭실대학교", logo: null },
  { name: "안양대학교", logo: null },
  { name: "이화여자대학교", logo: null },
  { name: "인하대학교", logo: null },
]

// Figma 2599:146806: 한 페이지에 공고 6개
const PUBLIC_NOTICE_PAGE_SIZE = 6

export function getMockPublicNotices(
  status: NoticeStatus,
  requestedPage: number,
): PublicNoticePage {
  const notices: NoticeSummary[] = PUBLIC_SCHOOLS.map(
    ({ name, logo }, index) => ({
      noticeId: `notice-public-${status}-${index + 1}`,
      title: `${name} UMC 11기 정규 모집`,
      schoolLogoImageUrl: logo,
      parts: DEFAULT_PARTS,
      ...DEFAULT_PERIOD,
    }),
  )
  const totalPages = Math.ceil(notices.length / PUBLIC_NOTICE_PAGE_SIZE)
  const page = Math.min(Math.max(requestedPage, 1), totalPages)
  const start = (page - 1) * PUBLIC_NOTICE_PAGE_SIZE
  return {
    notices: notices.slice(start, start + PUBLIC_NOTICE_PAGE_SIZE),
    page,
    totalPages,
  }
}
