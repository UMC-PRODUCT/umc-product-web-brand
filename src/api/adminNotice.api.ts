import {
  createMockAdminNoticeDetail,
  createMockAdminNoticeStore,
} from "./adminNotice.mock"
import {
  type AdminNoticeChapter,
  type AdminNoticeDetail,
} from "./adminNotice.types"

const mockNoticeStore = createMockAdminNoticeStore()

export const adminNoticeApi = {
  getNoticeChapters: async (): Promise<AdminNoticeChapter[]> =>
    mockNoticeStore.getChapters(),

  getNotice: async (noticeId: string): Promise<AdminNoticeDetail> =>
    createMockAdminNoticeDetail(noticeId),

  closeNotice: async (noticeId: string): Promise<void> =>
    mockNoticeStore.close(noticeId),

  reopenNotice: async (noticeId: string): Promise<void> =>
    mockNoticeStore.reopen(noticeId),

  deleteNotice: async (noticeId: string): Promise<void> =>
    mockNoticeStore.remove(noticeId),

  restoreNotice: async (noticeId: string): Promise<void> =>
    mockNoticeStore.restore(noticeId),
}
