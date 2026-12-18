import { useQuery } from "@tanstack/react-query"
import { useLocation, useNavigate } from "@tanstack/react-router"
import { Dialog, Pagination } from "@umc-product/react"
import { useState } from "react"

import { publicNoticesQuery } from "@/api/notice.queries"
import { type NoticeStatus } from "@/api/notice.types"

import { NoticeEmpty } from "./NoticeEmpty"
import { NoticeListItem } from "./NoticeListItem"
import { NoticeLoadError, NoticeLoading } from "./NoticePage"
import { NOTICE_MESSAGES } from "./noticeMessages"

interface PublicNoticeListProps {
  status: NoticeStatus
  page: number
  onPageChange: (page: number) => void
}

// Figma 2599:146806, 2599:148129 로그인하지 않은 사람이 보는 전체 학교 공고 목록.
// 본문은 로그인해야 볼 수 있어 카드를 누르면 로그인 안내 모달을 띄운다
export function PublicNoticeList({
  status,
  page,
  onPageChange,
}: PublicNoticeListProps) {
  const navigate = useNavigate()
  const currentPath = useLocation({
    select: (location) => `${location.pathname}${location.searchStr}`,
  })
  const [isLoginDialogOpen, setIsLoginDialogOpen] = useState(false)
  const { data, isError } = useQuery(publicNoticesQuery(status, page))
  const messages = NOTICE_MESSAGES[status]

  if (isError) return <NoticeLoadError>{messages.loadError}</NoticeLoadError>
  if (!data) return <NoticeLoading>{messages.loading}</NoticeLoading>
  if (data.notices.length === 0) return <NoticeEmpty message={messages.empty} />

  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-16)">
      <ul className="flex flex-col gap-(--umc-spacing-gap-12)">
        {data.notices.map((notice) => (
          <li key={notice.noticeId}>
            <NoticeListItem
              notice={notice}
              onSelect={() => setIsLoginDialogOpen(true)}
              status={status}
            />
          </li>
        ))}
      </ul>

      {data.totalPages > 1 && (
        <Pagination
          className="justify-center"
          onPageChange={onPageChange}
          page={data.page}
          totalPages={data.totalPages}
        />
      )}

      {/* Figma 2599:148114. 로그인하면 다른 학교 공고는 볼 수 없으므로 누른 공고가 아니라 보던 목록으로 돌아온다 */}
      <Dialog
        cancelLabel="닫기"
        confirmLabel="로그인하기"
        description="로그인 후 모집 공고의 상세 내용을 확인할 수 있어요."
        onConfirm={() =>
          void navigate({ to: "/login", search: { redirect: currentPath } })
        }
        onOpenChange={setIsLoginDialogOpen}
        open={isLoginDialogOpen}
        title="로그인이 필요한 서비스예요."
      />
    </div>
  )
}
