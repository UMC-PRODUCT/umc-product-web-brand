import {
  type AdminNoticeStatus,
  type AdminNoticeSummary,
} from "@/api/adminNotice.types"

const STATUS_ORDER: Record<AdminNoticeStatus, number> = { OPEN: 0, CLOSED: 1 }
const schoolNameCollator = new Intl.Collator("ko")

export function sortNotices(
  notices: readonly AdminNoticeSummary[],
): AdminNoticeSummary[] {
  return [...notices].sort(
    (a, b) =>
      STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
      schoolNameCollator.compare(a.schoolName, b.schoolName),
  )
}
