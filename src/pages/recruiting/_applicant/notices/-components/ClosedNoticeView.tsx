import { useQuery } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { Button } from "@umc-product/react"

import { NoticeNotFoundError } from "@/api/notice.api"
import { noticeDetailQuery } from "@/api/notice.queries"
import { cn } from "@/utils/cn"

import { NoticeDetailCard } from "./NoticeDetailCard"
import { NoticeLoadError, NoticeLoading } from "./NoticePage"
import { NOTICE_MESSAGES } from "./noticeMessages"

const NOT_FOUND_MESSAGE = "공고를 찾을 수 없어요."

interface ClosedNoticeViewProps {
  noticeId: string
  // 목록에서 들어온 상세에만 "이전" 버튼을 둔다. 마감 공고가 1건이면 돌아갈 목록이 없다
  showsBackButton?: boolean
}

// Figma 2599:149198(목록에서 연 상세), 1766:280982(마감 공고 1건)
export function ClosedNoticeView({
  noticeId,
  showsBackButton = false,
}: ClosedNoticeViewProps) {
  const navigate = useNavigate()
  const { data: notice, error } = useQuery(noticeDetailQuery(noticeId))

  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-16)">
      {notice ? (
        <NoticeDetailCard notice={notice} />
      ) : error ? (
        <NoticeLoadError>
          {error instanceof NoticeNotFoundError
            ? NOT_FOUND_MESSAGE
            : NOTICE_MESSAGES.closed.loadError}
        </NoticeLoadError>
      ) : (
        <NoticeLoading>{NOTICE_MESSAGES.closed.loading}</NoticeLoading>
      )}

      {/* Figma 2599:149630 버튼 줄: 카드 아래 간격 16, 좌우 여백 12 */}
      <div
        className={cn(
          "flex px-(--umc-spacing-padding-12)",
          showsBackButton ? "justify-between" : "justify-end",
        )}
      >
        {showsBackButton && (
          <Button
            color="neutral"
            onClick={() => void navigate({ to: "/recruiting/notices/closed" })}
            size="md"
            variant="weak"
          >
            이전
          </Button>
        )}
        {notice && (
          <Button className="w-[200px]" color="brand" disabled size="md">
            지원하기
          </Button>
        )}
      </div>
    </div>
  )
}
