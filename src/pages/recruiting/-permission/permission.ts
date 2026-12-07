import { type RecruitingRole, type RoleAssignment, type Viewer } from "./roles"

export type PageAccess = "edit" | "read" | "none"

export type SettingsPage = "generations" | "schools" | "chapters" | "curriculum"

export type RecruitingPage = SettingsPage | "headcount"

const SETTINGS_ACCESS: Record<
  SettingsPage,
  Record<RecruitingRole, PageAccess>
> = {
  generations: {
    SUPER_ADMIN: "edit",
    HQ_LEAD: "edit",
    HQ_ADMIN: "read",
    CHAPTER_ADMIN: "read",
    SCHOOL_ADMIN: "read",
    SCHOOL_STAFF: "read",
  },
  schools: {
    SUPER_ADMIN: "edit",
    HQ_LEAD: "edit",
    HQ_ADMIN: "read",
    CHAPTER_ADMIN: "read",
    SCHOOL_ADMIN: "read",
    SCHOOL_STAFF: "read",
  },
  chapters: {
    SUPER_ADMIN: "edit",
    HQ_LEAD: "edit",
    HQ_ADMIN: "read",
    CHAPTER_ADMIN: "none",
    SCHOOL_ADMIN: "none",
    SCHOOL_STAFF: "none",
  },
  curriculum: {
    SUPER_ADMIN: "edit",
    HQ_LEAD: "edit",
    HQ_ADMIN: "edit",
    CHAPTER_ADMIN: "read",
    SCHOOL_ADMIN: "read",
    SCHOOL_STAFF: "read",
  },
}

const ACCESS_RANK: Record<PageAccess, number> = { none: 0, read: 1, edit: 2 }

export function getSettingsAccess(
  viewer: Viewer,
  page: SettingsPage,
): PageAccess {
  return viewer.assignments.reduce<PageAccess>((highest, { role }) => {
    const access = SETTINGS_ACCESS[page][role]
    return ACCESS_RANK[access] > ACCESS_RANK[highest] ? access : highest
  }, "none")
}

const HEADCOUNT_ALL_CHAPTER_VIEWERS: ReadonlySet<RecruitingRole> = new Set([
  "SUPER_ADMIN",
  "HQ_LEAD",
  "HQ_ADMIN",
  "CHAPTER_ADMIN",
])

export type HeadcountScope =
  | { kind: "all" }
  | { kind: "schools"; schoolIds: string[] }
  | { kind: "none" }

export function getHeadcountScope(viewer: Viewer): HeadcountScope {
  const seesAllChapters = viewer.assignments.some(({ role }) =>
    HEADCOUNT_ALL_CHAPTER_VIEWERS.has(role),
  )
  if (seesAllChapters) return { kind: "all" }

  const schoolIds = viewer.assignments.flatMap((assignment) =>
    "schoolId" in assignment ? [assignment.schoolId] : [],
  )
  return schoolIds.length > 0
    ? { kind: "schools", schoolIds }
    : { kind: "none" }
}

export interface HeadcountTarget {
  chapterId: string
  schoolId: string
}

function assignmentCanEditHeadcount(
  assignment: RoleAssignment,
  target: HeadcountTarget,
): boolean {
  switch (assignment.role) {
    case "SUPER_ADMIN":
    case "HQ_LEAD":
      return true
    case "HQ_ADMIN":
      return false
    case "CHAPTER_ADMIN":
      return assignment.chapterId === target.chapterId
    case "SCHOOL_ADMIN":
    case "SCHOOL_STAFF":
      return assignment.schoolId === target.schoolId
  }
}

export function canEditHeadcount(
  viewer: Viewer,
  target: HeadcountTarget,
): boolean {
  return viewer.assignments.some((assignment) =>
    assignmentCanEditHeadcount(assignment, target),
  )
}

function assignmentCanAutoAssignHeadcount(
  assignment: RoleAssignment,
  chapterId: string,
): boolean {
  switch (assignment.role) {
    case "SUPER_ADMIN":
    case "HQ_LEAD":
      return true
    case "CHAPTER_ADMIN":
      return assignment.chapterId === chapterId
    case "HQ_ADMIN":
    case "SCHOOL_ADMIN":
    case "SCHOOL_STAFF":
      return false
  }
}

export function canAutoAssignHeadcount(
  viewer: Viewer,
  chapterId: string,
): boolean {
  return viewer.assignments.some((assignment) =>
    assignmentCanAutoAssignHeadcount(assignment, chapterId),
  )
}

function assignmentCanEditSchool(
  assignment: RoleAssignment,
  schoolId: string,
): boolean {
  switch (assignment.role) {
    case "SUPER_ADMIN":
    case "HQ_LEAD":
    case "HQ_ADMIN":
      return true
    case "CHAPTER_ADMIN":
      // 지부장은 본인 학교만 편집하지만 RoleAssignment에 schoolId가 없어 현재 판단할 수 없다 (BE 확인 필요)
      return false
    case "SCHOOL_ADMIN":
    case "SCHOOL_STAFF":
      return assignment.schoolId === schoolId
  }
}

export function canEditSchool(viewer: Viewer, schoolId: string): boolean {
  return viewer.assignments.some((assignment) =>
    assignmentCanEditSchool(assignment, schoolId),
  )
}

export function canViewPage(viewer: Viewer, page: RecruitingPage): boolean {
  if (page === "headcount") return getHeadcountScope(viewer).kind !== "none"
  return getSettingsAccess(viewer, page) !== "none"
}
