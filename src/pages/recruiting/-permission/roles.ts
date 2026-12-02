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
  | { role: "CHAPTER_ADMIN"; chapterId: string }
  | { role: "SCHOOL_ADMIN" | "SCHOOL_STAFF"; schoolId: string }

export interface Viewer {
  assignments: readonly RoleAssignment[]
}
