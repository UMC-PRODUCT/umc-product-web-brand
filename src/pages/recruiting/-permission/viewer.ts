import { type ChallengerRole, type MyInfo } from "@/api/member.types"

import { type RoleAssignment, type Viewer } from "./roles"

// 서버 직책(ChallengerRoleType) → 리크루팅 역할. docs/auth-and-api.md "내 정보와 역할" 표와 같다
// ownSchoolId는 내 정보의 소속 학교. 지부장이 본인 학교를 편집할 수 있는지 판단할 때 쓴다
function toAssignment(
  role: ChallengerRole,
  ownSchoolId: string | null,
): RoleAssignment | null {
  switch (role.roleType) {
    case "CENTRAL_PRESIDENT":
    case "CENTRAL_VICE_PRESIDENT":
      return { role: "HQ_LEAD" }
    case "CENTRAL_OPERATING_TEAM_MEMBER":
    case "CENTRAL_EDUCATION_TEAM_MEMBER":
      return { role: "HQ_ADMIN" }
    case "CHAPTER_PRESIDENT":
      return role.organizationType === "CHAPTER"
        ? {
            role: "CHAPTER_ADMIN",
            chapterId: role.organizationId,
            ...(ownSchoolId ? { schoolId: ownSchoolId } : {}),
          }
        : null
    case "SCHOOL_PRESIDENT":
    case "SCHOOL_VICE_PRESIDENT":
      return role.organizationType === "SCHOOL"
        ? { role: "SCHOOL_ADMIN", schoolId: role.organizationId }
        : null
    case "SCHOOL_ETC_ADMIN":
      return role.organizationType === "SCHOOL"
        ? { role: "SCHOOL_STAFF", schoolId: role.organizationId }
        : null
    // 교내 파트장을 리크루팅에서 어느 역할로 볼지 정해지지 않았다(#212). 정해지기 전에는 권한을 주지 않는다
    case "SCHOOL_PART_LEADER":
      return null
  }
}

// 내 정보 응답을 권한 함수의 입력으로 바꾼다. challengerRoles는 활성 기수의 직책만 담는다
export function toViewer(info: MyInfo): Viewer {
  const assignments: RoleAssignment[] = info.isSuperAdmin
    ? [{ role: "SUPER_ADMIN" }]
    : []
  for (const role of info.challengerRoles) {
    const assignment = toAssignment(role, info.schoolId)
    if (assignment) assignments.push(assignment)
  }
  return { assignments }
}

// 리크루팅 운영진 화면에 들어올 수 있는지. 역할이 하나라도 있으면 들어오고, 화면별 권한은 각 화면이 판단한다
export function isRecruitingAdmin(viewer: Viewer): boolean {
  return viewer.assignments.length > 0
}

// 프로필 메뉴에서 기수를 바꿀 수 있는지. SUPER_ADMIN과 HQ_LEAD(총괄·부총괄)만 바꾼다
export function canSwitchGeneration(viewer: Viewer): boolean {
  return viewer.assignments.some(
    ({ role }) => role === "SUPER_ADMIN" || role === "HQ_LEAD",
  )
}
