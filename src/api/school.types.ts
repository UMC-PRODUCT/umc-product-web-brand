// 기수별 학교 목록 응답 타입. 런타임 코드를 두지 않는다.
// 서버 v2 학교 목록 API 응답 확정 시 DTO 기준으로 필드를 맞춘다

export interface SchoolChapter {
  chapterId: string
  chapterName: string
}

export interface SchoolSummary {
  schoolId: string
  schoolName: string
  chapterId: string
  chapterName: string
  memberCount: number
  logoUrl: string | null
}
