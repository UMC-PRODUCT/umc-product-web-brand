// 기수별 지부 목록·저장 입력 타입. 런타임 코드를 두지 않는다.
// 서버 v2 지부 API 응답 확정 시 DTO 기준으로 필드를 맞춘다

export interface ChapterAssignment {
  chapterId: string
  chapterName: string
  schoolIds: string[]
}

// 지부 저장 요청 항목. 새로 만든 지부는 chapterId가 null이다
export interface ChapterInput {
  chapterId: string | null
  chapterName: string
  schoolIds: string[]
}
