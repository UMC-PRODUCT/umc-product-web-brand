import {
  type ChapterQuotaResponse,
  type RecruitingQuotaPreviewV2Request,
  type RecruitingQuotaPreviewV2Response,
  type RecruitingQuotaSaveV2Request,
  type RecruitingQuotaV2Response,
  type SchoolQuotaEntry,
  type SchoolQuotaResponse,
  type TrackCounts,
} from "./quota.types"

const MOCK_QUOTA_MODIFIED_AT = "2026-11-25T17:30:00Z"
const MOCK_APPLICANTS_AGGREGATED_AT = "2026-07-03T17:48:00Z"

interface MockSavedQuota {
  entry: SchoolQuotaEntry
  savedAt: string
}

const mockSavedQuotas = new Map<string, MockSavedQuota>()
let mockSaveCount = 0

type MockCounts = readonly [number, number, number, number]

function trackCounts([plan, design, webPe, mobilePe]: MockCounts): TrackCounts {
  return {
    plan: String(plan),
    design: String(design),
    webPe: String(webPe),
    mobilePe: String(mobilePe),
  }
}

function sumCounts(counts: MockCounts) {
  return counts.reduce((sum, count) => sum + count, 0)
}

function savedSchool(
  schoolId: string,
  schoolName: string,
  quota: MockCounts,
): SchoolQuotaResponse {
  return {
    schoolId,
    schoolName,
    ...trackCounts(quota),
    totalCount: String(sumCounts(quota)),
    isSet: true,
    lastModifiedAt: MOCK_QUOTA_MODIFIED_AT,
  }
}

function unsetSchool(
  schoolId: string,
  schoolName: string,
): SchoolQuotaResponse {
  return {
    schoolId,
    schoolName,
    ...trackCounts([0, 0, 0, 0]),
    totalCount: "0",
    isSet: false,
    lastModifiedAt: null,
  }
}

function splitCount(count: number, schoolCount: number, schoolIndex: number) {
  const evenShare = Math.floor(count / schoolCount)
  const getsLeftover = schoolIndex < count % schoolCount
  return evenShare + (getsLeftover ? 1 : 0)
}

function splitApplicants(
  applicants: MockCounts,
  schoolCount: number,
  schoolIndex: number,
): TrackCounts {
  const [plan, design, webPe, mobilePe] = applicants.map((count) =>
    splitCount(count, schoolCount, schoolIndex),
  )
  return trackCounts([plan ?? 0, design ?? 0, webPe ?? 0, mobilePe ?? 0])
}

function chapter(
  chapterId: string,
  chapterName: string,
  applicants: MockCounts,
  schools: SchoolQuotaResponse[],
): ChapterQuotaResponse {
  return {
    chapterId,
    chapterName,
    chapterApplicantCount: trackCounts(applicants),
    schools: schools.map((school, index) => ({
      ...school,
      applicantCount: splitApplicants(applicants, schools.length, index),
    })),
  }
}

function createMockChapters(): ChapterQuotaResponse[] {
  return [
    chapter(
      "1",
      "수달",
      [20, 18, 70, 66],
      [
        savedSchool("101", "하국대", [10, 8, 30, 30]),
        savedSchool("102", "파국대", [8, 8, 35, 30]),
        unsetSchool("103", "타국대"),
      ],
    ),
    chapter(
      "2",
      "아홀로틀",
      [12, 12, 50, 48],
      [
        savedSchool("201", "카국대", [6, 6, 25, 24]),
        savedSchool("202", "차국대", [6, 5, 25, 22]),
      ],
    ),
    chapter(
      "3",
      "캥거루",
      [0, 0, 0, 0],
      [unsetSchool("301", "자국대"), unsetSchool("302", "바국대")],
    ),
    chapter(
      "4",
      "쿼카",
      [41, 40, 145, 140],
      [
        savedSchool("401", "가국대", [10, 10, 30, 30]),
        savedSchool("402", "나국대", [10, 10, 30, 30]),
        savedSchool("403", "다국대", [8, 8, 40, 40]),
        unsetSchool("404", "라국대"),
        savedSchool("405", "마국대", [12, 12, 40, 40]),
      ],
    ),
    chapter(
      "5",
      "티라노",
      [9, 30, 100, 1000],
      [unsetSchool("501", "사국대"), unsetSchool("502", "아국대")],
    ),
  ]
}

function withSavedQuota(school: SchoolQuotaResponse): SchoolQuotaResponse {
  const saved = mockSavedQuotas.get(school.schoolId)
  if (!saved) return school
  const { plan, design, webPe, mobilePe } = saved.entry
  return {
    ...savedSchool(school.schoolId, school.schoolName, [
      plan,
      design,
      webPe,
      mobilePe,
    ]),
    lastModifiedAt: saved.savedAt,
    applicantCount: school.applicantCount,
  }
}

export function saveMockQuotas({ schools }: RecruitingQuotaSaveV2Request) {
  const savedAt = new Date().toISOString()
  for (const entry of schools) {
    mockSavedQuotas.set(String(entry.schoolId), { entry, savedAt })
  }
  mockSaveCount += 1
}

export function createMockQuotaOverview(): RecruitingQuotaV2Response {
  const chapters = createMockChapters().map((chapter) => ({
    ...chapter,
    schools: chapter.schools.map(withSavedQuota),
  }))
  return {
    totalApplicantCount: trackCounts([82, 100, 365, 1254]),
    aggregatedAt: MOCK_APPLICANTS_AGGREGATED_AT,
    chapters,
    revision: `mock-revision-${mockSaveCount}`,
    editableSchoolIds: chapters.flatMap(({ schools }) =>
      schools.map(({ schoolId }) => schoolId),
    ),
    autoAssignableChapterIds: chapters.map(({ chapterId }) => chapterId),
  }
}

function shareEvenly(
  applicants: TrackCounts,
  schoolCount: number,
): TrackCounts {
  const share = (count: string) => Math.floor(Number(count) / schoolCount)
  return trackCounts([
    share(applicants.plan),
    share(applicants.design),
    share(applicants.webPe),
    share(applicants.mobilePe),
  ])
}

export function createMockQuotaPreview({
  chapterId,
}: RecruitingQuotaPreviewV2Request): RecruitingQuotaPreviewV2Response {
  const chapters = createMockQuotaOverview().chapters.filter(
    (chapter) => chapterId === null || chapter.chapterId === String(chapterId),
  )
  return {
    chapters: chapters.map((chapter) => ({
      chapterId: chapter.chapterId,
      chapterName: chapter.chapterName,
      schools: chapter.schools.map(({ schoolId, schoolName }) => ({
        schoolId,
        schoolName,
        ...shareEvenly(chapter.chapterApplicantCount, chapter.schools.length),
      })),
    })),
  }
}
