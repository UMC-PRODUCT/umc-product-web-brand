import { type ChapterAssignment } from "./chapter.types"
import {
  type SchoolDetail,
  type SchoolInput,
  type SchoolSummary,
  type SchoolUpdateResult,
} from "./school.types"

// VITE_API_MOCK=true일 때 쓰는 기수별 학교 목록 mock 데이터 (5개 지부, 38개 학교).
// 지부 배정 mock(chapter.mock.ts)도 학교의 소속 지부를 이 목록에서 읽고 바꾼다
const MOCK_SCHOOL_SUMMARIES: readonly Omit<SchoolSummary, "canEdit">[] = [
  // 수달 (8)
  {
    schoolId: "101",
    schoolName: "숙명여자대학교",
    chapterId: "1",
    chapterName: "수달",
    memberCount: 72,
    logoUrl: null,
  },
  {
    schoolId: "102",
    schoolName: "성신여자대학교",
    chapterId: "1",
    chapterName: "수달",
    memberCount: 68,
    logoUrl: null,
  },
  {
    schoolId: "103",
    schoolName: "중앙대학교",
    chapterId: "1",
    chapterName: "수달",
    memberCount: 94,
    logoUrl: null,
  },
  {
    schoolId: "104",
    schoolName: "한국외국어대학교",
    chapterId: "1",
    chapterName: "수달",
    memberCount: 58,
    logoUrl: null,
  },
  {
    schoolId: "105",
    schoolName: "상명대학교",
    chapterId: "1",
    chapterName: "수달",
    memberCount: 51,
    logoUrl: null,
  },
  {
    schoolId: "106",
    schoolName: "동덕여자대학교",
    chapterId: "1",
    chapterName: "수달",
    memberCount: 47,
    logoUrl: null,
  },
  {
    schoolId: "107",
    schoolName: "덕성여자대학교",
    chapterId: "1",
    chapterName: "수달",
    memberCount: 43,
    logoUrl: null,
  },
  {
    schoolId: "108",
    schoolName: "서울여자대학교",
    chapterId: "1",
    chapterName: "수달",
    memberCount: 62,
    logoUrl: null,
  },

  // 아홀로틀 (8)
  {
    schoolId: "201",
    schoolName: "가톨릭대학교",
    chapterId: "2",
    chapterName: "아홀로틀",
    memberCount: 65,
    logoUrl: null,
  },
  {
    schoolId: "202",
    schoolName: "광운대학교",
    chapterId: "2",
    chapterName: "아홀로틀",
    memberCount: 76,
    logoUrl: null,
  },
  {
    schoolId: "203",
    schoolName: "명지대학교",
    chapterId: "2",
    chapterName: "아홀로틀",
    memberCount: 59,
    logoUrl: null,
  },
  {
    schoolId: "204",
    schoolName: "서울과학기술대학교",
    chapterId: "2",
    chapterName: "아홀로틀",
    memberCount: 81,
    logoUrl: null,
  },
  {
    schoolId: "205",
    schoolName: "숭실대학교",
    chapterId: "2",
    chapterName: "아홀로틀",
    memberCount: 88,
    logoUrl: null,
  },
  {
    schoolId: "206",
    schoolName: "인하대학교",
    chapterId: "2",
    chapterName: "아홀로틀",
    memberCount: 104,
    logoUrl: null,
  },
  {
    schoolId: "207",
    schoolName: "홍익대학교",
    chapterId: "2",
    chapterName: "아홀로틀",
    memberCount: 91,
    logoUrl: null,
  },
  {
    schoolId: "208",
    schoolName: "서경대학교",
    chapterId: "2",
    chapterName: "아홀로틀",
    memberCount: 39,
    logoUrl: null,
  },

  // 캥거루 (8)
  {
    schoolId: "301",
    schoolName: "가천대학교",
    chapterId: "3",
    chapterName: "캥거루",
    memberCount: 96,
    logoUrl: null,
  },
  {
    schoolId: "302",
    schoolName: "경기대학교",
    chapterId: "3",
    chapterName: "캥거루",
    memberCount: 64,
    logoUrl: null,
  },
  {
    schoolId: "303",
    schoolName: "단국대학교",
    chapterId: "3",
    chapterName: "캥거루",
    memberCount: 73,
    logoUrl: null,
  },
  {
    schoolId: "304",
    schoolName: "성균관대학교",
    chapterId: "3",
    chapterName: "캥거루",
    memberCount: 112,
    logoUrl: null,
  },
  {
    schoolId: "305",
    schoolName: "아주대학교",
    chapterId: "3",
    chapterName: "캥거루",
    memberCount: 85,
    logoUrl: null,
  },
  {
    schoolId: "306",
    schoolName: "경희대학교",
    chapterId: "3",
    chapterName: "캥거루",
    memberCount: 99,
    logoUrl: null,
  },
  {
    schoolId: "307",
    schoolName: "한국공학대학교",
    chapterId: "3",
    chapterName: "캥거루",
    memberCount: 54,
    logoUrl: null,
  },
  {
    schoolId: "308",
    schoolName: "용인대학교",
    chapterId: "3",
    chapterName: "캥거루",
    memberCount: 36,
    logoUrl: null,
  },

  // 쿼카 (7)
  {
    schoolId: "401",
    schoolName: "한양대학교 ERICA",
    chapterId: "4",
    chapterName: "쿼카",
    memberCount: 89,
    logoUrl: null,
  },
  {
    schoolId: "402",
    schoolName: "건국대학교",
    chapterId: "4",
    chapterName: "쿼카",
    memberCount: 108,
    logoUrl: null,
  },
  {
    schoolId: "403",
    schoolName: "동국대학교",
    chapterId: "4",
    chapterName: "쿼카",
    memberCount: 82,
    logoUrl: null,
  },
  {
    schoolId: "404",
    schoolName: "세종대학교",
    chapterId: "4",
    chapterName: "쿼카",
    memberCount: 77,
    logoUrl: null,
  },
  {
    schoolId: "405",
    schoolName: "서울시립대학교",
    chapterId: "4",
    chapterName: "쿼카",
    memberCount: 69,
    logoUrl: null,
  },
  {
    schoolId: "406",
    schoolName: "한성대학교",
    chapterId: "4",
    chapterName: "쿼카",
    memberCount: 53,
    logoUrl: null,
  },
  {
    schoolId: "407",
    schoolName: "삼육대학교",
    chapterId: "4",
    chapterName: "쿼카",
    memberCount: 45,
    logoUrl: null,
  },

  // 티라노 (7)
  {
    schoolId: "501",
    schoolName: "경북대학교",
    chapterId: "5",
    chapterName: "티라노",
    memberCount: 92,
    logoUrl: null,
  },
  {
    schoolId: "502",
    schoolName: "부산대학교",
    chapterId: "5",
    chapterName: "티라노",
    memberCount: 87,
    logoUrl: null,
  },
  {
    schoolId: "503",
    schoolName: "부경대학교",
    chapterId: "5",
    chapterName: "티라노",
    memberCount: 61,
    logoUrl: null,
  },
  {
    schoolId: "504",
    schoolName: "전남대학교",
    chapterId: "5",
    chapterName: "티라노",
    memberCount: 66,
    logoUrl: null,
  },
  {
    schoolId: "505",
    schoolName: "충남대학교",
    chapterId: "5",
    chapterName: "티라노",
    memberCount: 74,
    logoUrl: null,
  },
  {
    schoolId: "506",
    schoolName: "동아대학교",
    chapterId: "5",
    chapterName: "티라노",
    memberCount: 48,
    logoUrl: null,
  },
  {
    schoolId: "507",
    schoolName: "영남대학교",
    chapterId: "5",
    chapterName: "티라노",
    memberCount: 52,
    logoUrl: null,
  },
]

// 상세·수정 화면에서 쓰는 필드는 목록 mock에서 파생해 기본값을 채운다
export const MOCK_SCHOOLS: readonly SchoolDetail[] = MOCK_SCHOOL_SUMMARIES.map(
  (school) => ({
    ...school,
    canEdit: true,
    shortName: school.schoolName.replace("대학교", "대"),
    instagramUrl: "",
    youtubeUrl: "",
    kakaoUrl: "",
    memo: "",
    revision: null,
  }),
)

// 서버의 UUID 대신 겹치지 않는 순번을 편집 버전으로 쓴다
let revisionCount = 0

function nextMockRevision(): string {
  revisionCount += 1
  return `mock-revision-${revisionCount}`
}

// 등록·수정·삭제가 목록에 바로 보이도록 모듈 안에 들고 있는다. 새로고침하면 처음 값으로 돌아간다
let mockSchools: SchoolDetail[] = MOCK_SCHOOLS.map((school) => ({
  ...school,
  revision: nextMockRevision(),
}))
let createdCount = 0

// 서버 오류 코드(ORGANIZATION-0018, 0102, 0112)를 mock에서 흉내 낼 때 쓰는 결과. school.api.ts가 오류 클래스로 바꾼다
export type MockSchoolFailure =
  | "notFound"
  | "duplicate"
  | "deleteConflict"
  | "revisionConflict"

export class MockSchoolError extends Error {
  constructor(
    readonly failure: MockSchoolFailure,
    message: string,
  ) {
    super(message)
  }
}

export function toSchoolSummary({
  schoolId,
  schoolName,
  chapterId,
  chapterName,
  memberCount,
  logoUrl,
  canEdit,
}: SchoolDetail): SchoolSummary {
  return {
    schoolId,
    schoolName,
    chapterId,
    chapterName,
    memberCount,
    logoUrl,
    canEdit,
  }
}

// mock이 만든 로고 URL. 로고를 다시 바꾸거나 학교를 지우면 해제한다
const ownedLogoUrls = new Set<string>()

// mock은 업로드 대신 새 로고 파일로 자기 객체 URL을 만들어 저장한다.
// 폼의 미리보기 URL은 폼이 사라질 때 해제되므로 그대로 저장하지 않는다.
// createObjectURL이 없는 환경(jsdom 테스트)에서는 폼이 준 URL을 쓴다
function toMockLogoUrl(input: SchoolInput): string | null {
  if (input.logoFile === null || typeof URL.createObjectURL !== "function") {
    return input.logoUrl
  }
  const url = URL.createObjectURL(input.logoFile)
  ownedLogoUrls.add(url)
  return url
}

function releaseMockLogoUrl(url: string | null): void {
  if (url === null || !ownedLogoUrls.delete(url)) return
  if (typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(url)
}

function toMockFields(input: SchoolInput) {
  const { logoFile: _logoFile, ...fields } = input
  return {
    ...fields,
    schoolName: input.schoolName.trim(),
    logoUrl: toMockLogoUrl(input),
  }
}

export function listMockSchools(): SchoolSummary[] {
  return mockSchools.map(toSchoolSummary)
}

export function getMockSchool(schoolId: string): SchoolDetail {
  const found = mockSchools.find((school) => school.schoolId === schoolId)
  if (!found) throw new MockSchoolError("notFound", "학교를 찾을 수 없어요.")
  return { ...found }
}

function normalizeSchoolName(name: string): string {
  return name.trim().toLowerCase()
}

// 서버처럼 대소문자와 앞뒤 공백을 무시하고 같은 이름이 있으면 거절한다. 수정은 자기 자신을 빼고 비교한다
function assertUniqueSchoolName(name: string, exceptSchoolId?: string): void {
  const normalized = normalizeSchoolName(name)
  if (
    mockSchools.some(
      (school) =>
        school.schoolId !== exceptSchoolId &&
        normalizeSchoolName(school.schoolName) === normalized,
    )
  ) {
    throw new MockSchoolError(
      "duplicate",
      "같은 이름의 학교가 있어요. 기존 학교를 선택해주세요.",
    )
  }
}

// 서버처럼 revision을 보낸 요청만 검사한다
function assertCurrentRevision(
  school: SchoolDetail,
  revision: string | null,
): void {
  if (revision !== null && revision !== school.revision) {
    throw new MockSchoolError(
      "revisionConflict",
      "학교 정보가 변경됐어요. 다시 조회한 뒤 저장해주세요.",
    )
  }
}

export function createMockSchool(input: SchoolInput): void {
  assertUniqueSchoolName(input.schoolName)
  // 거절할 등록에는 로고 URL을 만들지 않도록 이름을 먼저 검사한다
  const fields = toMockFields(input)
  createdCount += 1
  mockSchools = [
    ...mockSchools,
    {
      ...fields,
      // 서버 ID처럼 숫자 문자열로 둔다. 지부 배정 저장 요청은 학교 ID를 숫자로 보낸다
      schoolId: String(9000 + createdCount),
      chapterId: null,
      chapterName: null,
      memberCount: 0,
      canEdit: true,
      revision: nextMockRevision(),
    },
  ]
}

export function updateMockSchool(
  schoolId: string,
  input: SchoolInput,
  revision: string | null,
): SchoolUpdateResult {
  const existing = getMockSchool(schoolId)
  // 거절할 수정에는 로고 URL을 만들지 않도록 revision과 이름을 먼저 검사한다
  assertCurrentRevision(existing, revision)
  assertUniqueSchoolName(input.schoolName, schoolId)
  const fields = toMockFields(input)
  if (fields.logoUrl !== existing.logoUrl) releaseMockLogoUrl(existing.logoUrl)
  const result: SchoolUpdateResult = {
    ...fields,
    schoolId,
    chapterId: existing.chapterId,
    chapterName: existing.chapterName,
    revision: nextMockRevision(),
  }
  mockSchools = mockSchools.map((school) =>
    school.schoolId === schoolId
      ? {
          ...result,
          memberCount: existing.memberCount,
          canEdit: existing.canEdit,
        }
      : school,
  )
  return result
}

// 서버는 지부에 배정된 학교의 기수 참여를 해제하지 않는다 (ORGANIZATION-0102).
// 서버 순서대로 지부 배정을 revision보다 먼저 검사한다
export function removeMockSchool(
  schoolId: string,
  revision: string | null,
): void {
  const existing = getMockSchool(schoolId)
  if (existing.chapterId !== null) {
    throw new MockSchoolError(
      "deleteConflict",
      "이미 등록됐거나 배정된 학교의 기수 참여를 변경할 수 없어요.",
    )
  }
  assertCurrentRevision(existing, revision)
  releaseMockLogoUrl(existing.logoUrl)
  mockSchools = mockSchools.filter((school) => school.schoolId !== schoolId)
}

// 지부 배정 mock 저장 시 학교 목록의 지부 탭과 소속 지부 표시가 함께 바뀌도록 동기화한다
export function applyChapterAssignments(
  assignments: readonly ChapterAssignment[],
): void {
  const chapterBySchoolId = new Map<
    string,
    { chapterId: string; chapterName: string }
  >()
  for (const chapter of assignments) {
    for (const schoolId of chapter.schoolIds) {
      chapterBySchoolId.set(schoolId, {
        chapterId: chapter.chapterId,
        chapterName: chapter.chapterName,
      })
    }
  }

  mockSchools = mockSchools.map((school) => {
    const assigned = chapterBySchoolId.get(school.schoolId)
    return {
      ...school,
      chapterId: assigned?.chapterId ?? null,
      chapterName: assigned?.chapterName ?? null,
    }
  })
}
