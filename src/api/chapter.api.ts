import {
  getMockChapterAssignments,
  MockChapterError,
  replaceMockChapterAssignments,
} from "./chapter.mock"
import {
  type ChapterAssignments,
  type ChapterAssignmentsV2Response,
  type ChapterAssignmentV2Request,
  type ChapterSaveInput,
  type ReplaceChapterAssignmentsV2Request,
} from "./chapter.types"
import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import { getServerErrorCode, getServerErrorMessage } from "./errors"
import { type ApiResponse } from "./response"

// 같은 기수에 같은 이름의 지부가 있다 (409 ORGANIZATION-0030)
export class ChapterNameDuplicateError extends Error {}
// 조회한 뒤 다른 사람이 배정을 바꿨거나 학교 참여가 바뀌었다 (409 ORGANIZATION-0103). message는 서버 문장
export class ChapterAssignmentsConflictError extends Error {}

// 서버 오류 코드 (OrganizationErrorCode)
const CHAPTER_NAME_DUPLICATED_CODE = "ORGANIZATION-0030"
const CHAPTER_ASSIGNMENTS_CONFLICT_CODE = "ORGANIZATION-0103"

const CHAPTER_NAME_DUPLICATED_MESSAGE = "이미 있는 지부 이름이에요."
const CHAPTER_ASSIGNMENTS_CONFLICT_MESSAGE =
  "지부 배정이 변경됐어요. 다시 조회한 뒤 저장해주세요."

const isMock = () => import.meta.env.VITE_API_MOCK === "true"

function roleParams(challengerRoleId: string | null) {
  return challengerRoleId === null ? {} : { params: { challengerRoleId } }
}

export function toChapterAssignments(
  response: ChapterAssignmentsV2Response,
): ChapterAssignments {
  const toSchool = ({
    schoolId,
    schoolName,
  }: ChapterAssignmentsV2Response["unassignedSchools"][number]) => ({
    schoolId: String(schoolId),
    schoolName,
  })
  return {
    revision: response.revision,
    chapters: response.chapters.map((chapter) => ({
      chapterId: String(chapter.chapterId),
      chapterName: chapter.chapterName,
      schoolIds: chapter.schools.map(({ schoolId }) => String(schoolId)),
    })),
    schools: [
      ...response.unassignedSchools.map(toSchool),
      ...response.chapters.flatMap((chapter) => chapter.schools.map(toSchool)),
    ],
  }
}

// 서버 Long 필드는 숫자로 보낸다 (quotaSaveRequest와 같은 방식)
export function toReplaceRequest(
  input: ChapterSaveInput,
): ReplaceChapterAssignmentsV2Request {
  return {
    revision: input.revision,
    chapters: input.chapters.map((chapter): ChapterAssignmentV2Request => {
      const name = chapter.chapterName.trim()
      const schoolIds = chapter.schoolIds.map(Number)
      return chapter.chapterId === null
        ? { temporaryKey: chapter.key, name, schoolIds }
        : { chapterId: Number(chapter.chapterId), name, schoolIds }
    }),
    deletedChapterIds: input.deletedChapterIds.map(Number),
  }
}

function toChapterError(error: unknown): unknown {
  if (error instanceof MockChapterError) {
    if (error.failure === "duplicate")
      return new ChapterNameDuplicateError(error.message)
    if (error.failure === "conflict")
      return new ChapterAssignmentsConflictError(error.message)
    return error
  }
  const code = getServerErrorCode(error)
  if (code === CHAPTER_NAME_DUPLICATED_CODE) {
    return new ChapterNameDuplicateError(
      getServerErrorMessage(error) ?? CHAPTER_NAME_DUPLICATED_MESSAGE,
    )
  }
  if (code === CHAPTER_ASSIGNMENTS_CONFLICT_CODE) {
    return new ChapterAssignmentsConflictError(
      getServerErrorMessage(error) ?? CHAPTER_ASSIGNMENTS_CONFLICT_MESSAGE,
    )
  }
  return error
}

export const chapterApi = {
  // 지부별 학교, 배정 대기 학교, 편집 버전. 중앙 운영진과 지부장이 볼 수 있다
  list: async (
    gisuId: string,
    challengerRoleId: string | null,
  ): Promise<ChapterAssignments> => {
    if (isMock()) return toChapterAssignments(getMockChapterAssignments())
    const { data } = await api.get<ApiResponse<ChapterAssignmentsV2Response>>(
      ENDPOINTS.chapter.assignments(gisuId),
      roleParams(challengerRoleId),
    )
    return toChapterAssignments(data.result)
  },

  // 지부 생성·이름 변경·삭제와 학교 배정을 한 번에 저장하고 저장된 결과를 돌려준다. 중앙 운영진만 저장할 수 있다
  save: async (
    gisuId: string,
    challengerRoleId: string | null,
    input: ChapterSaveInput,
  ): Promise<ChapterAssignments> => {
    const request = toReplaceRequest(input)
    try {
      if (isMock()) {
        return toChapterAssignments(replaceMockChapterAssignments(request))
      }
      const { data } = await api.put<ApiResponse<ChapterAssignmentsV2Response>>(
        ENDPOINTS.chapter.assignments(gisuId),
        request,
        roleParams(challengerRoleId),
      )
      return toChapterAssignments(data.result)
    } catch (error) {
      throw toChapterError(error)
    }
  },
}
