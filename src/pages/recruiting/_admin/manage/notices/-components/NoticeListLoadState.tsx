import { Button } from "@umc-product/react"

import { getServerErrorMessage } from "@/api/errors"

export const NOTICE_LIST_LOADING_MESSAGE = "모집 공고를 불러오고 있어요."
export const NOTICE_LIST_FAILED_MESSAGE = "모집 공고를 불러오지 못했어요."

const STATUS_CARD =
  "flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-xl border border-teal-grey-100 bg-white text-body-2-medium text-teal-grey-500"

export function NoticeListLoading() {
  return (
    <p className={STATUS_CARD} role="status">
      {NOTICE_LIST_LOADING_MESSAGE}
    </p>
  )
}

interface NoticeListLoadErrorProps {
  error: unknown
  isRetrying: boolean
  onRetry: () => void
}

export function NoticeListLoadError({
  error,
  isRetrying,
  onRetry,
}: NoticeListLoadErrorProps) {
  return (
    <div className={STATUS_CARD} role="alert">
      <p>{getServerErrorMessage(error) ?? NOTICE_LIST_FAILED_MESSAGE}</p>
      <Button color="white" isLoading={isRetrying} onClick={onRetry} size="sm">
        다시 시도
      </Button>
    </div>
  )
}
