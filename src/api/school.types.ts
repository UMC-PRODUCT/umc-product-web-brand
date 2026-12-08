// 기수별 학교 목록·상세·입력 타입. 런타임 코드를 두지 않는다.
// 서버 v2 학교 API 응답 확정 시 DTO 기준으로 필드를 맞춘다

export interface SchoolChapter {
  chapterId: string
  chapterName: string
}

export interface SchoolSummary {
  schoolId: string
  schoolName: string
  // 새로 등록한 학교는 지부 관리 화면에서 배정하기 전까지 지부가 비어 있다
  chapterId: string | null
  chapterName: string | null
  memberCount: number
  logoUrl: string | null
}

// 학교 등록·수정 폼에서 보내는 값. 지부는 별도 지부 관리 화면에서 배정한다
export interface SchoolInput {
  schoolName: string
  shortName: string
  logoUrl: string | null
  instagramUrl: string
  youtubeUrl: string
  kakaoUrl: string
  memo: string
}

export interface SchoolDetail extends SchoolSummary {
  shortName: string
  instagramUrl: string
  youtubeUrl: string
  kakaoUrl: string
  memo: string
}
