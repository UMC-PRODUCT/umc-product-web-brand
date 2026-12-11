import { useQuery } from "@tanstack/react-query"
import { Button, Panel, PanelCloseButton, Skeleton } from "@umc-product/react"

import { type AdminNoticeSummary } from "@/api/adminNotice.types"
import { getServerErrorMessage } from "@/api/errors"

import { noticeDetailQuery } from "../-api/notices.queries"

export const NOTICE_DETAIL_FAILED_MESSAGE = "모집 공고를 불러오지 못했어요."

const SKELETON_WIDTHS = ["92%", "84%", "88%", "60%"] as const

interface NoticeDetailPanelProps {
  notice: AdminNoticeSummary | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function NoticeDetailPanel({
  notice,
  open,
  onOpenChange,
}: NoticeDetailPanelProps) {
  const detail = useQuery(noticeDetailQuery(notice?.noticeId ?? null))

  return (
    <Panel
      className="[--umc-panel-width:868px]"
      headSlot={<PanelCloseButton />}
      onOpenChange={onOpenChange}
      open={open}
      title={detail.data?.title ?? notice?.title ?? ""}
    >
      <div className="max-h-[468px] overflow-y-auto pt-2 pb-5">
        {detail.isError ? (
          <div className="flex flex-col items-start gap-3" role="alert">
            <p className="text-body-1-regular text-teal-grey-600">
              {getServerErrorMessage(detail.error) ??
                NOTICE_DETAIL_FAILED_MESSAGE}
            </p>
            <Button
              color="white"
              isLoading={detail.isRefetching}
              onClick={() => detail.refetch()}
              size="sm"
            >
              다시 시도
            </Button>
          </div>
        ) : detail.data ? (
          <p className="whitespace-pre-wrap text-body-1-regular text-teal-grey-600">
            {detail.data.content}
          </p>
        ) : (
          <div aria-hidden="true" className="flex flex-col gap-3">
            {SKELETON_WIDTHS.map((width) => (
              <Skeleton height={18} key={width} width={width} />
            ))}
          </div>
        )}
      </div>
    </Panel>
  )
}
