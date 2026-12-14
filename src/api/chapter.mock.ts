import {
  type ChapterAssignmentsV2Response,
  type ReplaceChapterAssignmentsV2Request,
} from "./chapter.types"
import {
  applyChapterAssignments,
  listMockSchools,
  MOCK_SCHOOLS,
} from "./school.mock"

// VITE_API_MOCK=true일 때 쓰는 지부 배정 mock. 서버와 같은 응답·요청 모양을 주고받아 chapter.api.ts의 변환을 함께 거친다.
// 학교의 소속 지부는 학교 mock(school.mock.ts)에 두고, 여기에는 지부 이름만 둔다. 새로고침하면 처음 값으로 돌아간다

interface MockChapter {
  chapterId: string
  chapterName: string
}

function buildInitialChapters(): MockChapter[] {
  const byId = new Map<string, MockChapter>()
  for (const { chapterId, chapterName } of MOCK_SCHOOLS) {
    if (chapterId === null || chapterName === null || byId.has(chapterId))
      continue
    byId.set(chapterId, { chapterId, chapterName })
  }
  return [...byId.values()]
}

let mockChapters: MockChapter[] = buildInitialChapters()

// 서버 오류(ORGANIZATION-0103 편집 버전 충돌, 0030 지부명 중복, 0104 배정 형태 오류)를 흉내 낼 때 쓰는 결과
export type MockChapterFailure = "conflict" | "duplicate" | "invalid"

export class MockChapterError extends Error {
  constructor(
    readonly failure: MockChapterFailure,
    message: string,
  ) {
    super(message)
  }
}

const byNumericId = (a: { id: string }, b: { id: string }) =>
  Number(a.id) - Number(b.id) || a.id.localeCompare(b.id)

// 서버처럼 배정 내용이 바뀌면 달라지는 편집 버전을 만든다
function toRevision(content: unknown): string {
  const text = JSON.stringify(content)
  let hash = 5381
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 33 + text.charCodeAt(index)) >>> 0
  }
  return `mock-${hash.toString(16)}`
}

export function getMockChapterAssignments(): ChapterAssignmentsV2Response {
  const schools = listMockSchools()
  const toSchool = ({ schoolId, schoolName }: (typeof schools)[number]) => ({
    schoolId,
    schoolName,
  })
  const sortSchools = (items: typeof schools) =>
    items
      .map((school) => ({ id: school.schoolId, school }))
      .sort(byNumericId)
      .map(({ school }) => toSchool(school))

  const chapters = mockChapters
    .map((chapter) => ({ id: chapter.chapterId, chapter }))
    .sort(byNumericId)
    .map(({ chapter }) => ({
      chapterId: chapter.chapterId,
      chapterName: chapter.chapterName,
      schools: sortSchools(
        schools.filter((school) => school.chapterId === chapter.chapterId),
      ),
    }))
  const chapterIds = new Set(mockChapters.map(({ chapterId }) => chapterId))
  const unassignedSchools = sortSchools(
    schools.filter(
      (school) =>
        school.chapterId === null || !chapterIds.has(school.chapterId),
    ),
  )
  return {
    revision: toRevision({ chapters, unassignedSchools }),
    chapters,
    unassignedSchools,
  }
}

// 서버 ReplaceChapterAssignmentsService.validate와 같은 순서로 검사한다
function validate(request: ReplaceChapterAssignmentsV2Request): void {
  const invalid = () =>
    new MockChapterError("invalid", "지부와 참여 학교의 배정을 확인해주세요.")
  const current = new Set(mockChapters.map(({ chapterId }) => chapterId))
  const participants = new Set(
    listMockSchools().map(({ schoolId }) => schoolId),
  )
  const handled = new Set(request.deletedChapterIds.map(String))
  if (
    handled.size !== request.deletedChapterIds.length ||
    [...handled].some((id) => !current.has(id))
  ) {
    throw invalid()
  }

  const keys = new Set<string>()
  const names = new Set<string>()
  const schools = new Set<string>()
  for (const chapter of request.chapters) {
    if ("chapterId" in chapter) {
      const id = String(chapter.chapterId)
      if (!current.has(id) || handled.has(id)) throw invalid()
      handled.add(id)
    } else if (
      chapter.temporaryKey.trim() === "" ||
      keys.has(chapter.temporaryKey)
    ) {
      throw invalid()
    } else {
      keys.add(chapter.temporaryKey)
    }
    const name = chapter.name.trim()
    if (names.has(name)) {
      throw new MockChapterError(
        "duplicate",
        "해당 기수에 같은 이름의 지부가 이미 있어요. 다른 이름을 입력해주세요.",
      )
    }
    names.add(name)
    for (const schoolId of chapter.schoolIds.map(String)) {
      if (!participants.has(schoolId) || schools.has(schoolId)) throw invalid()
      schools.add(schoolId)
    }
  }
  if (handled.size !== current.size) throw invalid()
}

export function replaceMockChapterAssignments(
  request: ReplaceChapterAssignmentsV2Request,
): ChapterAssignmentsV2Response {
  if (request.revision !== getMockChapterAssignments().revision) {
    throw new MockChapterError(
      "conflict",
      "지부 배정이 변경됐어요. 다시 조회한 뒤 저장해주세요.",
    )
  }
  validate(request)

  const nextId = () =>
    String(
      Math.max(0, ...mockChapters.map(({ chapterId }) => Number(chapterId))) +
        1,
    )
  const assignments = request.chapters.map((chapter) => {
    const chapterId =
      "chapterId" in chapter ? String(chapter.chapterId) : nextId()
    const next = { chapterId, chapterName: chapter.name.trim() }
    if (!("chapterId" in chapter)) mockChapters = [...mockChapters, next]
    return { ...next, schoolIds: chapter.schoolIds.map(String) }
  })
  mockChapters = assignments.map(({ chapterId, chapterName }) => ({
    chapterId,
    chapterName,
  }))
  applyChapterAssignments(assignments)
  return getMockChapterAssignments()
}

// 테스트가 끝날 때 처음 지부와 학교 배정으로 되돌린다
export function resetMockChapterAssignments(): void {
  mockChapters = buildInitialChapters()
  const schoolIdsByChapter = new Map<string, string[]>()
  for (const { schoolId, chapterId } of MOCK_SCHOOLS) {
    if (chapterId === null) continue
    schoolIdsByChapter.set(chapterId, [
      ...(schoolIdsByChapter.get(chapterId) ?? []),
      schoolId,
    ])
  }
  applyChapterAssignments(
    mockChapters.map((chapter) => ({
      ...chapter,
      schoolIds: schoolIdsByChapter.get(chapter.chapterId) ?? [],
    })),
  )
}
