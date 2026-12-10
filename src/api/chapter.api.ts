import { type ChapterAssignment, type ChapterInput } from "./chapter.types"
import { applyChapterAssignments } from "./school.api"
import { MOCK_SCHOOLS } from "./school.mock"

// 지부 조회·저장 API가 아직 없어 화면 흐름만 mock으로 연결한다.
// 지부 API가 나오면 ENDPOINTS에 경로를 추가하고 이 파일의 함수만 실제 요청으로 바꾼다.

export class ChapterNameDuplicateError extends Error {}

function buildInitialChapters(): ChapterAssignment[] {
  const byId = new Map<string, ChapterAssignment>()
  for (const school of MOCK_SCHOOLS) {
    if (school.chapterId === null || school.chapterName === null) continue
    const existing = byId.get(school.chapterId)
    if (existing) {
      existing.schoolIds.push(school.schoolId)
    } else {
      byId.set(school.chapterId, {
        chapterId: school.chapterId,
        chapterName: school.chapterName,
        schoolIds: [school.schoolId],
      })
    }
  }
  return [...byId.values()]
}

// 지부 저장 결과가 목록과 학교 관리 화면에 바로 보이도록 모듈 안에 들고 있는다. 새로고침하면 처음 값으로 돌아간다
let mockChapters: ChapterAssignment[] = buildInitialChapters()
let createdChapterCount = 0

function cloneChapter(chapter: ChapterAssignment): ChapterAssignment {
  return {
    chapterId: chapter.chapterId,
    chapterName: chapter.chapterName,
    schoolIds: [...chapter.schoolIds],
  }
}

export const chapterApi = {
  list: async (_generationId: string): Promise<ChapterAssignment[]> =>
    mockChapters.map(cloneChapter),

  save: async (
    _generationId: string,
    chapters: ChapterInput[],
  ): Promise<ChapterAssignment[]> => {
    const seenNames = new Set<string>()
    for (const chapter of chapters) {
      const normalized = chapter.chapterName.trim()
      if (seenNames.has(normalized)) {
        throw new ChapterNameDuplicateError("이미 있는 지부 이름이에요.")
      }
      seenNames.add(normalized)
    }

    const nextChapters: ChapterAssignment[] = chapters.map((chapter) => {
      let chapterId = chapter.chapterId
      if (chapterId === null) {
        createdChapterCount += 1
        chapterId = `created-chapter-${createdChapterCount}`
      }
      return {
        chapterId,
        chapterName: chapter.chapterName.trim(),
        schoolIds: [...chapter.schoolIds],
      }
    })

    mockChapters = nextChapters
    applyChapterAssignments(nextChapters)
    return nextChapters.map(cloneChapter)
  },
}

// adoptViewerSchool이 mock 학교 ID를 서버 ID로 바꿨을 때 지부 배정도 같은 학교를 가리키게 한다
export function renameChapterSchoolId(fromId: string, toId: string): void {
  mockChapters = mockChapters.map((chapter) => ({
    ...chapter,
    schoolIds: chapter.schoolIds.map((schoolId) =>
      schoolId === fromId ? toId : schoolId,
    ),
  }))
}
