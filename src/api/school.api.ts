import { type ChapterAssignment } from "./chapter.types"
import { MOCK_SCHOOLS } from "./school.mock"
import {
  type SchoolDetail,
  type SchoolInput,
  type SchoolSummary,
} from "./school.types"

// 학교 조회·등록·수정·삭제 API가 아직 없어 화면 흐름만 mock으로 연결한다.
// 학교 API가 나오면 ENDPOINTS에 경로를 추가하고 이 파일의 함수만 실제 요청으로 바꾼다.

// 등록·수정·삭제가 목록에 바로 보이도록 모듈 안에 들고 있는다. 새로고침하면 처음 값으로 돌아간다
let mockSchools: SchoolDetail[] = MOCK_SCHOOLS.map((school) => ({ ...school }))
let removedSchools: SchoolDetail[] = []
let createdCount = 0

export class SchoolNotFoundError extends Error {}
export class SchoolCreateError extends Error {}
export class SchoolUpdateError extends Error {}

// 서버가 거절하는 경우(이미 등록된 학교 이름)를 mock에서는 공백을 제거한 이름으로 흉내 낸다. exceptSchoolId는 수정 중인 자기 자신
function hasSchoolName(schoolName: string, exceptSchoolId?: string): boolean {
  const normalized = schoolName.trim()
  return mockSchools.some(
    (school) =>
      school.schoolName.trim() === normalized &&
      school.schoolId !== exceptSchoolId,
  )
}

function toSchoolSummary({
  schoolId,
  schoolName,
  chapterId,
  chapterName,
  memberCount,
  logoUrl,
}: SchoolDetail): SchoolSummary {
  return {
    schoolId,
    schoolName,
    chapterId,
    chapterName,
    memberCount,
    logoUrl,
  }
}

export const schoolApi = {
  list: async (_generationId: string): Promise<SchoolSummary[]> =>
    mockSchools.map(toSchoolSummary),

  detail: async (
    _generationId: string,
    schoolId: string,
  ): Promise<SchoolDetail> => {
    const found = mockSchools.find((school) => school.schoolId === schoolId)
    if (!found) throw new SchoolNotFoundError("없는 학교예요.")
    return { ...found }
  },

  create: async (
    _generationId: string,
    input: SchoolInput,
  ): Promise<SchoolDetail> => {
    const schoolName = input.schoolName.trim()
    if (hasSchoolName(schoolName))
      throw new SchoolCreateError("이미 등록된 학교예요.")
    createdCount += 1
    const created: SchoolDetail = {
      ...input,
      schoolId: `created-${createdCount}`,
      schoolName,
      chapterId: null,
      chapterName: null,
      memberCount: 0,
    }
    mockSchools = [...mockSchools, created]
    return { ...created }
  },

  update: async (
    _generationId: string,
    schoolId: string,
    input: SchoolInput,
  ): Promise<SchoolDetail> => {
    const existing = mockSchools.find((school) => school.schoolId === schoolId)
    if (!existing) throw new SchoolUpdateError("없는 학교예요.")
    const schoolName = input.schoolName.trim()
    if (hasSchoolName(schoolName, schoolId))
      throw new SchoolUpdateError("이미 등록된 학교예요.")
    const updated: SchoolDetail = {
      ...input,
      schoolId: existing.schoolId,
      schoolName,
      chapterId: existing.chapterId,
      chapterName: existing.chapterName,
      memberCount: existing.memberCount,
    }
    mockSchools = mockSchools.map((school) =>
      school.schoolId === schoolId ? updated : school,
    )
    return { ...updated }
  },

  remove: async (_generationId: string, schoolId: string): Promise<void> => {
    removedSchools = [
      ...removedSchools,
      ...mockSchools.filter((school) => school.schoolId === schoolId),
    ]
    mockSchools = mockSchools.filter((school) => school.schoolId !== schoolId)
  },

  // 삭제 토스트의 "되돌리기"에서 부른다
  restore: async (_generationId: string, schoolId: string): Promise<void> => {
    const restored = removedSchools.filter(
      (school) => school.schoolId === schoolId,
    )
    removedSchools = removedSchools.filter(
      (school) => school.schoolId !== schoolId,
    )
    mockSchools = [...mockSchools, ...restored]
  },
}

// 지부 관리 mock 저장 시 학교 목록의 지부 탭과 소속 지부 표시가 함께 바뀌도록 동기화한다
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

// 로그인한 운영진의 소속 학교를 mock 목록에 맞춘다. 서버가 주는 학교 ID(member/me)는 mock ID(101 등)와 달라
// 그대로 두면 본인 학교를 찾지 못해 학교 역할도 모든 학교를 읽기 전용으로 본다.
// 같은 이름의 mock 학교가 있으면 그 학교의 ID를 서버 ID로 바꾸고 바꾸기 전 ID를 돌려준다. 없으면 새로 넣는다.
// 학교 API가 나오면 이 함수와 호출부(viewerSchool.mock.ts)를 지운다
export function adoptViewerSchool(school: {
  schoolId: string
  schoolName: string | null
}): string | null {
  if (mockSchools.some(({ schoolId }) => schoolId === school.schoolId)) {
    return null
  }

  const schoolName = school.schoolName?.trim() || null
  const sameName = schoolName
    ? mockSchools.find((mock) => mock.schoolName.trim() === schoolName)
    : undefined
  if (sameName) {
    mockSchools = mockSchools.map((mock) =>
      mock === sameName ? { ...mock, schoolId: school.schoolId } : mock,
    )
    return sameName.schoolId
  }

  mockSchools = [
    ...mockSchools,
    {
      schoolId: school.schoolId,
      schoolName: schoolName ?? "소속 학교",
      shortName: "",
      chapterId: null,
      chapterName: null,
      memberCount: 0,
      logoUrl: null,
      instagramUrl: "",
      youtubeUrl: "",
      kakaoUrl: "",
      memo: "",
    },
  ]
  return null
}
