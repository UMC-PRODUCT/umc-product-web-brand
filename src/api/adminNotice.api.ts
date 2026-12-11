import {
  createMockAdminNoticeChapters,
  createMockAdminNoticeDetail,
} from "./adminNotice.mock"
import {
  type AdminNoticeChapter,
  type AdminNoticeDetail,
} from "./adminNotice.types"

export const adminNoticeApi = {
  getNoticeChapters: async (): Promise<AdminNoticeChapter[]> =>
    createMockAdminNoticeChapters(),

  getNotice: async (noticeId: string): Promise<AdminNoticeDetail> =>
    createMockAdminNoticeDetail(noticeId),
}
