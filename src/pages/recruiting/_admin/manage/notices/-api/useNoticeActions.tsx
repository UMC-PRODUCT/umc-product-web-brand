import { useQueryClient } from "@tanstack/react-query"
import { CheckCircleIcon, WarningIcon } from "@umc-product/icons"
import { useToast } from "@umc-product/react"

import { adminNoticeApi } from "@/api/adminNotice.api"
import { type AdminNoticeSummary } from "@/api/adminNotice.types"
import { getServerErrorMessage } from "@/api/errors"

import { adminNoticeKeys } from "./notices.queries"

export const NOTICE_TOAST_WIDTH = 400
export const NOTICE_CLOSED_MESSAGE = "모집공고가 마감 처리되었어요."
export const NOTICE_DELETED_MESSAGE = "모집 공고가 삭제되었어요."
export const NOTICE_CLOSE_FAILED_MESSAGE =
  "모집 공고를 마감하지 못했어요. 다시 시도해 주세요."
export const NOTICE_DELETE_FAILED_MESSAGE =
  "모집 공고를 삭제하지 못했어요. 다시 시도해 주세요."
export const NOTICE_UNDO_FAILED_MESSAGE =
  "되돌리지 못했어요. 다시 시도해 주세요."
const UNDO_LABEL = "되돌리기"

interface NoticeChange {
  apply: (noticeId: string) => Promise<void>
  undo: (noticeId: string) => Promise<void>
  doneMessage: string
  failedMessage: string
}

const CLOSE_NOTICE: NoticeChange = {
  apply: adminNoticeApi.closeNotice,
  undo: adminNoticeApi.reopenNotice,
  doneMessage: NOTICE_CLOSED_MESSAGE,
  failedMessage: NOTICE_CLOSE_FAILED_MESSAGE,
}

const DELETE_NOTICE: NoticeChange = {
  apply: adminNoticeApi.deleteNotice,
  undo: adminNoticeApi.restoreNotice,
  doneMessage: NOTICE_DELETED_MESSAGE,
  failedMessage: NOTICE_DELETE_FAILED_MESSAGE,
}

export function useNoticeActions() {
  const queryClient = useQueryClient()
  const toast = useToast()

  const refreshNotices = () =>
    queryClient.invalidateQueries({ queryKey: adminNoticeKeys.chapters() })

  const showError = (error: unknown, fallbackMessage: string) => {
    toast.show({
      message: getServerErrorMessage(error) ?? fallbackMessage,
      color: "error",
      icon: <WarningIcon weight="fill" />,
      width: NOTICE_TOAST_WIDTH,
    })
  }

  const undoChange = async (change: NoticeChange, noticeId: string) => {
    try {
      await change.undo(noticeId)
    } catch (error) {
      showError(error, NOTICE_UNDO_FAILED_MESSAGE)
      return
    }
    await refreshNotices()
  }

  const applyChange = async (
    change: NoticeChange,
    notice: AdminNoticeSummary,
  ) => {
    try {
      await change.apply(notice.noticeId)
    } catch (error) {
      showError(error, change.failedMessage)
      return
    }
    await refreshNotices()
    toast.show({
      message: change.doneMessage,
      color: "error",
      icon: <CheckCircleIcon weight="fill" />,
      width: NOTICE_TOAST_WIDTH,
      action: {
        label: UNDO_LABEL,
        onClick: () => void undoChange(change, notice.noticeId),
      },
    })
  }

  return {
    closeNotice: (notice: AdminNoticeSummary) =>
      applyChange(CLOSE_NOTICE, notice),
    deleteNotice: (notice: AdminNoticeSummary) =>
      applyChange(DELETE_NOTICE, notice),
  }
}
