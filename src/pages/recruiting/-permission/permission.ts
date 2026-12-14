import { type RecruitingRole, type RoleAssignment, type Viewer } from "./roles"

export type PageAccess = "edit" | "read" | "none"

export type SettingsPage = "generations" | "schools" | "chapters" | "curriculum"

export type ManagePage = "questions" | "notices"

export type RecruitingPage = SettingsPage | ManagePage | "headcount"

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
    HQ_ADMIN: "edit",
    CHAPTER_ADMIN: "read",
    SCHOOL_ADMIN: "read",
    SCHOOL_STAFF: "read",
  },
  chapters: {
    SUPER_ADMIN: "edit",
    HQ_LEAD: "edit",
    HQ_ADMIN: "edit",
    CHAPTER_ADMIN: "read",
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

const MANAGE_ACCESS: Record<ManagePage, Record<RecruitingRole, PageAccess>> = {
  questions: {
    SUPER_ADMIN: "edit",
    HQ_LEAD: "edit",
    HQ_ADMIN: "edit",
    CHAPTER_ADMIN: "edit",
    SCHOOL_ADMIN: "edit",
    SCHOOL_STAFF: "none",
  },
  notices: {
    SUPER_ADMIN: "read",
    HQ_LEAD: "read",
    HQ_ADMIN: "read",
    CHAPTER_ADMIN: "edit",
    SCHOOL_ADMIN: "edit",
    SCHOOL_STAFF: "edit",
  },
}

const ACCESS_RANK: Record<PageAccess, number> = { none: 0, read: 1, edit: 2 }

function getHighestAccess(
  viewer: Viewer,
  accessByRole: Record<RecruitingRole, PageAccess>,
): PageAccess {
  return viewer.assignments.reduce<PageAccess>((highest, { role }) => {
    const access = accessByRole[role]
    return ACCESS_RANK[access] > ACCESS_RANK[highest] ? access : highest
  }, "none")
}

export function getSettingsAccess(
  viewer: Viewer,
  page: SettingsPage,
): PageAccess {
  return getHighestAccess(viewer, SETTINGS_ACCESS[page])
}

export function getManageAccess(viewer: Viewer, page: ManagePage): PageAccess {
  return getHighestAccess(viewer, MANAGE_ACCESS[page])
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
    // 지부장도 소속 학교(schoolId)를 갖지만 모집 인원은 위에서 전체 범위로 본다. 학교 역할만 고른다
    assignment.role === "SCHOOL_ADMIN" || assignment.role === "SCHOOL_STAFF"
      ? [assignment.schoolId]
      : [],
  )
  return schoolIds.length > 0
    ? { kind: "schools", schoolIds }
    : { kind: "none" }
}

const NOTICE_ALL_CHAPTER_VIEWERS: ReadonlySet<RecruitingRole> = new Set([
  "SUPER_ADMIN",
  "HQ_LEAD",
  "HQ_ADMIN",
  "CHAPTER_ADMIN",
])

export type NoticeListScope = "all-chapters" | "own-chapter"

export function getNoticeListScope(viewer: Viewer): NoticeListScope {
  return viewer.assignments.some(({ role }) =>
    NOTICE_ALL_CHAPTER_VIEWERS.has(role),
  )
    ? "all-chapters"
    : "own-chapter"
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
      // 지부장은 본인이 소속된 학교만 편집한다. 소속 학교는 member/me의 schoolId로 알 수 있다
      return assignment.schoolId === schoolId
    case "SCHOOL_ADMIN":
    case "SCHOOL_STAFF":
      return assignment.schoolId === schoolId
  }
}

function assignmentCanManageNotice(
  assignment: RoleAssignment,
  schoolId: string,
): boolean {
  switch (assignment.role) {
    case "SUPER_ADMIN":
    case "HQ_LEAD":
    case "HQ_ADMIN":
      return false
    case "CHAPTER_ADMIN":
    case "SCHOOL_ADMIN":
    case "SCHOOL_STAFF":
      return assignment.schoolId === schoolId
  }
}

export function canManageNotice(viewer: Viewer, schoolId: string): boolean {
  return viewer.assignments.some((assignment) =>
    assignmentCanManageNotice(assignment, schoolId),
  )
}

export function canEditSchool(viewer: Viewer, schoolId: string): boolean {
  return viewer.assignments.some((assignment) =>
    assignmentCanEditSchool(assignment, schoolId),
  )
}

export function canViewPage(viewer: Viewer, page: RecruitingPage): boolean {
  switch (page) {
    case "headcount":
      return getHeadcountScope(viewer).kind !== "none"
    case "questions":
    case "notices":
      return getManageAccess(viewer, page) !== "none"
    default:
      return getSettingsAccess(viewer, page) !== "none"
  }
}
