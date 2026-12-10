import {
  type RecruitingQuotaSaveV2Request,
  type SchoolQuotaEntry,
} from "@/api/quota.types"

import {
  type ChapterQuota,
  type QuotaSnapshot,
  type SchoolQuotaRow,
} from "../-components/headcountTypes"
import { findChangedRows } from "../-components/quotaCalculation"

function toSchoolQuotaEntry({
  schoolId,
  quotaByPart,
}: SchoolQuotaRow): SchoolQuotaEntry {
  return {
    schoolId: Number(schoolId),
    plan: quotaByPart.plan ?? 0,
    design: quotaByPart.design ?? 0,
    webPe: quotaByPart.webPe ?? 0,
    mobilePe: quotaByPart.mobilePe ?? 0,
  }
}

export function toQuotaSaveRequest(
  chapters: readonly ChapterQuota[],
  base: QuotaSnapshot,
): RecruitingQuotaSaveV2Request {
  return {
    revision: base.revision,
    schools: findChangedRows(chapters, base.chapters).map(toSchoolQuotaEntry),
  }
}
