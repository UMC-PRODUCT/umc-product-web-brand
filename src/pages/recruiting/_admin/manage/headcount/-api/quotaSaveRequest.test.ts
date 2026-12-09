import { describe, expect, it } from "vitest"

import {
  type RecruitingQuotaV2Response,
  type SchoolQuotaResponse,
} from "@/api/quota.types"

import { withCellQuota } from "../-components/quotaCalculation"
import { toHeadcountOverview } from "./headcountOverview"
import { toQuotaSaveRequest } from "./quotaSaveRequest"

const SAVED_AT = "2026-12-01T09:00:00Z"

const HA: SchoolQuotaResponse = {
  schoolId: "101",
  schoolName: "하국대",
  plan: "2",
  design: "2",
  webPe: "5",
  mobilePe: "5",
  totalCount: "14",
  isSet: true,
  lastModifiedAt: SAVED_AT,
}

const PA: SchoolQuotaResponse = {
  schoolId: "102",
  schoolName: "파국대",
  plan: "0",
  design: "0",
  webPe: "0",
  mobilePe: "0",
  totalCount: "0",
  isSet: false,
  lastModifiedAt: null,
}

const RESPONSE: RecruitingQuotaV2Response = {
  totalApplicantCount: {
    plan: "10",
    design: "10",
    webPe: "30",
    mobilePe: "30",
  },
  aggregatedAt: SAVED_AT,
  chapters: [
    {
      chapterId: "1",
      chapterName: "수달",
      chapterApplicantCount: {
        plan: "10",
        design: "10",
        webPe: "30",
        mobilePe: "30",
      },
      schools: [HA, PA],
    },
  ],
  revision: SAVED_AT,
  editableSchoolIds: ["101", "102"],
  autoAssignableChapterIds: ["1"],
}

function editPaWebPe(response: RecruitingQuotaV2Response) {
  const overview = toHeadcountOverview(response)
  const [otter] = overview.chapters
  if (!otter) throw new Error("지부가 없습니다")
  const edited = withCellQuota(otter, { schoolId: "102", partId: "webPe" }, 3)
  return toQuotaSaveRequest([edited], overview)
}

describe("toQuotaSaveRequest", () => {
  it("표를 만든 응답의 revision과 달라진 학교만 4개 트랙 값을 모두 담는다", () => {
    expect(editPaWebPe(RESPONSE)).toEqual({
      revision: SAVED_AT,
      schools: [{ schoolId: 102, plan: 0, design: 0, webPe: 3, mobilePe: 0 }],
    })
  })

  it("TO를 처음 저장하는 기수는 revision을 null로 보낸다", () => {
    expect(editPaWebPe({ ...RESPONSE, revision: null }).revision).toBeNull()
  })

  it("달라진 학교가 없으면 학교 목록이 비어 있다", () => {
    const overview = toHeadcountOverview(RESPONSE)

    expect(toQuotaSaveRequest(overview.chapters, overview).schools).toEqual([])
  })
})
