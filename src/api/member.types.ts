// 내 정보 응답 타입. 런타임 코드를 두지 않는다. 권한 함수와 가드가 import해도
// axios와 SSO 패키지가 딸려 오지 않게 하기 위해서다 (verbatimModuleSyntax는 타입 import도 남긴다)

// 서버 ChallengerRoleType (common/domain/enums/ChallengerRoleType.java)
export type ChallengerRoleType =
  | "CENTRAL_PRESIDENT"
  | "CENTRAL_VICE_PRESIDENT"
  | "CENTRAL_OPERATING_TEAM_MEMBER"
  | "CENTRAL_EDUCATION_TEAM_MEMBER"
  | "CHAPTER_PRESIDENT"
  | "SCHOOL_PRESIDENT"
  | "SCHOOL_VICE_PRESIDENT"
  | "SCHOOL_PART_LEADER"
  | "SCHOOL_ETC_ADMIN"

// 서버 OrganizationType
export type OrganizationType = "CENTRAL" | "CHAPTER" | "SCHOOL"

// 활성 기수의 운영진 직책 하나 (ChallengerRoleInfo)
export interface ChallengerRole {
  id: string
  roleType: ChallengerRoleType
  organizationType: OrganizationType
  // CENTRAL은 기수 ID, CHAPTER는 지부 ID, SCHOOL은 학교 ID
  organizationId: string
  gisuId: string
}

// GET /api/v2/member/me (MemberSummaryV2Response) 중 리크루팅이 쓰는 필드.
// 서버의 Long ID는 문자열로 온다. 필요한 필드가 생기면 서버 DTO를 보고 추가한다
export interface MyInfo {
  id: string
  name: string
  nickname: string | null
  schoolId: string | null
  schoolName: string | null
  profileImageLink: string | null
  isSuperAdmin: boolean
  currentGisuMemberInfo: {
    gisuId: string
    generation: string
    isAdmin: boolean
    roleTypes: ChallengerRoleType[]
  } | null
  challengerRoles: ChallengerRole[]
}
