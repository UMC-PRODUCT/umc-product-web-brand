export const RECRUITING_ROLES = [
  "SUPER_ADMIN",
  "HQ_LEAD",
  "HQ_ADMIN",
  "CHAPTER_ADMIN",
  "SCHOOL_ADMIN",
  "SCHOOL_STAFF",
] as const

export type RecruitingRole = (typeof RECRUITING_ROLES)[number]

export type RoleAssignment =
  | { role: "SUPER_ADMIN" | "HQ_LEAD" | "HQ_ADMIN" }
  // schoolId는 지부장 본인이 소속된 학교(member/me의 schoolId). 응답에 없으면 비워 둔다
  | { role: "CHAPTER_ADMIN"; chapterId: string; schoolId?: string }
  | { role: "SCHOOL_ADMIN" | "SCHOOL_STAFF"; schoolId: string }

export interface Viewer {
  assignments: readonly RoleAssignment[]
}
