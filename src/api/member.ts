import { queryOptions } from "@tanstack/react-query"

import { api } from "./client"
import { type ApiResponse } from "./response"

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
  isSuperAdmin: boolean
  currentGisuMemberInfo: {
    gisuId: string
    generation: string
    isAdmin: boolean
    roleTypes: ChallengerRoleType[]
  } | null
  challengerRoles: ChallengerRole[]
}

// 역할과 소속은 서버가 판단한 값만 쓴다. 권한 판단에 쓰이므로 mock을 두지 않는다
export async function getMyInfo(): Promise<MyInfo> {
  const { data } = await api.get<ApiResponse<MyInfo>>("/v2/member/me")
  return data.result
}

export const memberKeys = {
  all: ["member"] as const,
  me: () => [...memberKeys.all, "me"] as const,
}

export const myInfoQuery = () =>
  queryOptions({ queryKey: memberKeys.me(), queryFn: getMyInfo })
