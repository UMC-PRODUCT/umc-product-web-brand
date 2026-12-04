import {
  type ChapterQuota,
  type PartApplicantCount,
} from "../-components/headcountTypes"

export const SAMPLE_GENERATION_LABEL = "UMC 11th"

export const SAMPLE_APPLICANTS_UPDATED_AT = new Date(2026, 6, 4, 2, 48)
const SAMPLE_QUOTA_UPDATED_AT = new Date(2026, 10, 26, 2, 30)

type SamplePartId = "pm" | "design" | "web" | "mobile"

const SAMPLE_PARTS: readonly { partId: SamplePartId; label: string }[] = [
  { partId: "pm", label: "PM" },
  { partId: "design", label: "Design" },
  { partId: "web", label: "Web PE" },
  { partId: "mobile", label: "Mobile PE" },
]

function applicantsOf(
  counts: Record<SamplePartId, number>,
): PartApplicantCount[] {
  return SAMPLE_PARTS.map(({ partId, label }) => ({
    partId,
    label,
    applicantCount: counts[partId],
  }))
}

export const SAMPLE_ALL_APPLICANTS = applicantsOf({
  pm: 82,
  design: 100,
  web: 365,
  mobile: 1254,
})

export const SAMPLE_CHAPTERS: readonly ChapterQuota[] = [
  {
    chapterId: "otter",
    chapterName: "수달",
    status: "auto",
    updatedAt: SAMPLE_QUOTA_UPDATED_AT,
    parts: applicantsOf({ pm: 20, design: 18, web: 70, mobile: 66 }),
    rows: [
      {
        schoolId: "school-ha",
        schoolName: "하국대",
        hasApplicants: true,
        quotaByPart: { pm: 10, design: 8, web: 30, mobile: 30 },
        total: 78,
      },
      {
        schoolId: "school-pa",
        schoolName: "파국대",
        hasApplicants: true,
        quotaByPart: { pm: 8, design: 8, web: 35, mobile: 30 },
        total: 81,
      },
      {
        schoolId: "school-ta",
        schoolName: "타국대",
        hasApplicants: false,
        quotaByPart: {},
        total: 0,
      },
    ],
    remainder: {
      quotaByPart: { pm: 2, design: 2, web: 5, mobile: 6 },
      total: 15,
    },
    chapterTotal: {
      quotaByPart: { pm: 18, design: 16, web: 65, mobile: 60 },
      total: 159,
    },
  },
  {
    chapterId: "axolotl",
    chapterName: "아홀로틀",
    status: "manual",
    updatedAt: SAMPLE_QUOTA_UPDATED_AT,
    parts: applicantsOf({ pm: 12, design: 12, web: 50, mobile: 48 }),
    rows: [
      {
        schoolId: "school-ka",
        schoolName: "카국대",
        hasApplicants: true,
        quotaByPart: { pm: 6, design: 6, web: 25, mobile: 24 },
        total: 61,
      },
      {
        schoolId: "school-cha",
        schoolName: "차국대",
        hasApplicants: true,
        quotaByPart: { pm: 6, design: 5, web: 25, mobile: 22 },
        total: 58,
      },
    ],
    remainder: {
      quotaByPart: { pm: 0, design: 1, web: 0, mobile: 2 },
      total: 3,
    },
    chapterTotal: {
      quotaByPart: { pm: 12, design: 11, web: 50, mobile: 46 },
      total: 119,
    },
  },
  {
    chapterId: "kangaroo",
    chapterName: "캥거루",
    status: "auto",
    updatedAt: SAMPLE_QUOTA_UPDATED_AT,
    parts: applicantsOf({ pm: 0, design: 0, web: 0, mobile: 0 }),
    rows: [],
    remainder: { quotaByPart: {}, total: 0 },
    chapterTotal: { quotaByPart: {}, total: 0 },
  },
  {
    chapterId: "quokka",
    chapterName: "쿼카",
    status: "auto",
    updatedAt: SAMPLE_QUOTA_UPDATED_AT,
    parts: applicantsOf({ pm: 41, design: 40, web: 145, mobile: 140 }),
    rows: [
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
    ],
    remainder: {
      quotaByPart: { pm: 1, design: 0, web: 5, mobile: 0 },
      total: 6,
    },
    chapterTotal: {
      quotaByPart: { pm: 40, design: 40, web: 140, mobile: 140 },
      total: 360,
    },
  },
  {
    chapterId: "tyranno",
    chapterName: "티라노",
    status: "unset",
    updatedAt: SAMPLE_QUOTA_UPDATED_AT,
    parts: applicantsOf({ pm: 9, design: 30, web: 100, mobile: 1000 }),
    rows: [
      {
        schoolId: "school-sa",
        schoolName: "사국대",
        hasApplicants: true,
        quotaByPart: { pm: 0, design: 0, web: 0, mobile: 0 },
        total: 0,
      },
      {
        schoolId: "school-a",
        schoolName: "아국대",
        hasApplicants: true,
        quotaByPart: { pm: 0, design: 0, web: 0, mobile: 0 },
        total: 0,
      },
    ],
    remainder: {
      quotaByPart: { pm: 9, design: 30, web: 100, mobile: 1000 },
      total: 1139,
    },
    chapterTotal: {
      quotaByPart: { pm: 0, design: 0, web: 0, mobile: 0 },
      total: 0,
    },
  },
]
