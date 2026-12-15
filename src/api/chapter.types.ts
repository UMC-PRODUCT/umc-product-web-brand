// 기수별 지부 배정 타입과 서버 v2 지부 배정 API DTO. 런타임 코드를 두지 않는다

// 지부 관리 화면에 놓이는 학교 한 곳. 그 기수에 참여하는 학교만 온다
export interface ChapterSchool {
  schoolId: string
  schoolName: string
}

export interface ChapterAssignment {
  chapterId: string
  chapterName: string
  schoolIds: string[]
}

// 조회·저장 결과. revision은 저장할 때 그대로 돌려보내는 편집 버전이다
export interface ChapterAssignments {
  revision: string
  chapters: ChapterAssignment[]
  // 지부에 배정된 학교와 배정 대기 학교를 모두 담는다 (배정 대기 학교가 먼저)
  schools: ChapterSchool[]
}

// 저장 요청 항목. 새로 만든 지부는 chapterId가 null이고 key를 임시 키로 보낸다
export interface ChapterInput {
  key: string
  chapterId: string | null
  chapterName: string
  schoolIds: string[]
}

export interface ChapterSaveInput {
  revision: string
  chapters: ChapterInput[]
  // 마지막으로 받은 지부 중 화면에서 지운 지부
  deletedChapterIds: string[]
}

// ---- 서버 v2 지부 배정 API (RecruitingChapterAssignmentsV2Controller) ----
// 서버가 숫자를 모두 문자열로 직렬화한다(JacksonConfig WRITE_NUMBERS_AS_STRINGS). ID가 문자열로 온다

export interface ChapterAssignmentSchoolV2Response {
  schoolId: string
  schoolName: string
}

// 지부와 소속 학교 (ChapterWithSchoolsInfo). 지부는 chapterId, 학교는 schoolId 오름차순
export interface ChapterWithSchoolsV2Response {
  chapterId: string
  chapterName: string
  schools: ChapterAssignmentSchoolV2Response[]
}

// 조회·저장 응답 (ChapterAssignmentsInfo)
export interface ChapterAssignmentsV2Response {
  revision: string
  chapters: ChapterWithSchoolsV2Response[]
  unassignedSchools: ChapterAssignmentSchoolV2Response[]
}

// 저장 요청의 지부 한 건 (ReplaceChapterAssignmentsV2Request.ChapterRequest).
// 기존 지부는 chapterId만, 새 지부는 temporaryKey만 보낸다
export type ChapterAssignmentV2Request =
  | { chapterId: number; name: string; schoolIds: number[] }
  | { temporaryKey: string; name: string; schoolIds: number[] }

// 일괄 저장 요청 (ReplaceChapterAssignmentsV2Request).
// 조회한 지부는 모두 chapters나 deletedChapterIds 중 한 곳에 한 번씩 들어가야 한다
export interface ReplaceChapterAssignmentsV2Request {
  revision: string
  chapters: ChapterAssignmentV2Request[]
  deletedChapterIds: number[]
}
