import {
  type PartApplicantCount,
  type QuotaSummary,
  type SchoolQuotaRow,
} from "../-components/headcountTypes"

export const SAMPLE_APPLICANTS_UPDATED_AT = new Date(2026, 6, 4, 2, 48)
export const SAMPLE_QUOTA_UPDATED_AT = new Date(2026, 10, 26, 2, 30)

export const SAMPLE_CHAPTER_NAME = "쿼카"

export const SAMPLE_PART_APPLICANTS: readonly PartApplicantCount[] = [
  { partId: "pm", label: "PM", applicantCount: 41 },
  { partId: "design", label: "Design", applicantCount: 40 },
  { partId: "web", label: "Web PE", applicantCount: 145 },
  { partId: "mobile", label: "Mobile PE", applicantCount: 140 },
]

export const SAMPLE_SCHOOL_ROWS: readonly SchoolQuotaRow[] = [
  {
    schoolId: "school-ga",
    schoolName: "가국대",
    hasApplicants: true,
    quotaByPart: { pm: 10, design: 10, web: 30, mobile: 30 },
    total: 80,
  },
  {
    schoolId: "school-na",
    schoolName: "나국대",
    hasApplicants: true,
    quotaByPart: { pm: 10, design: 10, web: 30, mobile: 30 },
    total: 80,
  },
  {
    schoolId: "school-da",
    schoolName: "다국대",
    hasApplicants: true,
    quotaByPart: { pm: 8, design: 8, web: 40, mobile: 40 },
    total: 96,
  },
  {
    schoolId: "school-ra",
    schoolName: "라국대",
    hasApplicants: false,
    quotaByPart: {},
    total: 0,
  },
  {
    schoolId: "school-ma",
    schoolName: "마국대",
    hasApplicants: true,
    quotaByPart: { pm: 12, design: 12, web: 40, mobile: 40 },
    total: 104,
  },
]

export const SAMPLE_REMAINDER: QuotaSummary = {
  quotaByPart: { pm: 1, design: 0, web: 5, mobile: 0 },
  total: 6,
}

export const SAMPLE_CHAPTER_TOTAL: QuotaSummary = {
  quotaByPart: { pm: 40, design: 40, web: 140, mobile: 140 },
  total: 360,
}
