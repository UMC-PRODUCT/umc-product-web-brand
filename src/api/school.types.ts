// 기수별 학교 목록·상세·입력 타입과 서버 v2 학교 API DTO. 런타임 코드를 두지 않는다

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
  // 서버가 직책으로 판단한 이 학교 정보 수정 가능 여부
  canEdit: boolean
}

// 학교 등록·수정 폼에서 보내는 값. 지부는 별도 지부 관리 화면에서 배정한다
export interface SchoolInput {
  schoolName: string
  shortName: string
  // 기존 서버 로고 URL 또는 새로 고른 파일의 미리보기 URL
  logoUrl: string | null
  // 사용자가 새로 고른 로고 파일. 로고를 바꾸지 않았으면 null
  logoFile: File | null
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
  // 동시 수정을 막는 편집 버전. 서버가 주지 않으면 null이고, 그때는 수정·삭제에 싣지 않는다
  revision: string | null
}

// 수정 응답에는 인원과 수정 권한이 없다
export type SchoolUpdateResult = Omit<SchoolDetail, "memberCount" | "canEdit">

// ---- 서버 v2 학교 API (RecruitingSchoolV2Controller) ----
// 서버가 숫자를 모두 문자열로 직렬화한다(JacksonConfig WRITE_NUMBERS_AS_STRINGS). ID·memberCount·페이지 값이 문자열로 온다

export type SchoolLinkType = "KAKAO" | "YOUTUBE" | "INSTAGRAM"

export interface SchoolLinkV2 {
  title: string
  type: SchoolLinkType
  url: string
}

// 목록·상세 응답의 학교 한 건 (SchoolResponse)
export interface RecruitingSchoolV2Response {
  chapterId: string | null
  chapterName: string | null
  schoolName: string
  shortName: string | null
  schoolId: string
  remark: string | null
  logoImageUrl: string | null
  links: SchoolLinkV2[] | null
  isActive: boolean
  createdAt: string | null
  updatedAt: string | null
  memberCount: string
  canEdit: boolean
  // 운영 서버는 아직 주지 않는다
  revision?: string
}

// 수정 응답. 상세 응답에서 memberCount와 canEdit이 빠진다
export type UpdateSchoolV2Response = Omit<
  RecruitingSchoolV2Response,
  "memberCount" | "canEdit"
>

// 목록 응답 (SchoolPageResponse). page는 0부터이고 페이지 값도 문자열로 온다
export interface RecruitingSchoolPageV2Response {
  schools: RecruitingSchoolV2Response[]
  page: string
  size: string
  totalElements: string
  totalPages: string
}

// 등록 요청 (RecruitingSchoolV2Request.Register). 새 학교는 로고가 필수다
export interface RegisterSchoolV2Request {
  schoolName: string
  shortName: string
  remark: string
  logoFileId: string
  links: SchoolLinkV2[]
}

// 수정 요청 (RecruitingSchoolV2Request.Update). 보내지 않은 필드는 유지, 빈 문자열·빈 배열은 비운다.
// 로고를 바꾸지 않으면 logoFileId를 보내지 않는다
export interface UpdateSchoolV2Request {
  schoolName: string
  shortName: string
  remark: string
  logoFileId?: string
  removeLogo: boolean
  links: SchoolLinkV2[]
  // 조회 때 받은 값. 생략하면 서버가 검사하지 않고, 빈 문자열은 400이다
  revision?: string
}

// 로고 업로드 준비 요청 (PrepareSchoolLogoV2Request)
export interface PrepareSchoolLogoV2Request {
  fileName: string
  contentType: string
  fileSize: number
}

// 로고 업로드 준비 응답 (FileUploadInfo)
export interface SchoolLogoUploadV2Response {
  fileId: string
  uploadUrl: string
  uploadMethod: string
  headers: Record<string, string> | null
  expiresAt: string
}
