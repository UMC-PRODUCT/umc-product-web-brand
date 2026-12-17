import { z } from "zod"

const noticeListSearchSchema = z.object({
  // 비로그인 목록의 페이지. 첫 페이지는 주소에 적지 않는다
  page: z.coerce.number().int().min(1).optional().catch(undefined),
})

export type NoticeListSearch = z.infer<typeof noticeListSearchSchema>

export function parseNoticeListSearch(
  search: Record<string, unknown>,
): NoticeListSearch {
  return noticeListSearchSchema.parse(search)
}
