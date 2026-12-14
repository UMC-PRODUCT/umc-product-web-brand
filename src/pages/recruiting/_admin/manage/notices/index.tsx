import { useQuery } from "@tanstack/react-query"
import { createFileRoute, redirect } from "@tanstack/react-router"
import { SegmentedControl } from "@umc-product/react"
import { useState } from "react"
import { z } from "zod"

import {
  type AdminNoticeChapter,
  type AdminNoticeSummary,
} from "@/api/adminNotice.types"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import {
  canManageNotice,
  getManageAccess,
  getNoticeListScope,
} from "@/pages/recruiting/-permission/permission"

import { noticeChaptersQuery } from "./-api/notices.queries"
import { useNoticeActions } from "./-api/useNoticeActions"
import { type NoticeAction } from "./-components/NoticeActionMenu"
import { NoticeChapterSection } from "./-components/NoticeChapterSection"
import {
  NoticeConfirmDialog,
  type NoticeConfirmTarget,
} from "./-components/NoticeConfirmDialog"
import { NoticeDetailPanel } from "./-components/NoticeDetailPanel"
import {
  NoticeListLoadError,
  NoticeListLoading,
} from "./-components/NoticeListLoadState"

const PAGE_DESCRIPTION = "지부별 모집 공고를 확인하고 관리해요."
const ALL_CHAPTERS_TAB = "all"
const QUESTIONS_PATH = "/recruiting/manage/questions"

const noticesSearchSchema = z.object({
  chapter: z
    .union([z.string(), z.number()])
    .transform(String)
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute("/recruiting/_admin/manage/notices/")({
  validateSearch: (search: Record<string, unknown>) =>
    noticesSearchSchema.parse(search),
  beforeLoad: ({ context }) => {
    if (getManageAccess(context.viewer, "notices") === "none") {
      throw redirect({ to: "/recruiting/manage/headcount", replace: true })
    }
  },
  component: RecruitmentNoticesPage,
})

function RecruitmentNoticesPage() {
  return (
    <div className="px-(--umc-spacing-padding-32) pt-(--umc-spacing-padding-48) pb-[80px]">
      <div className="flex max-w-[1052px] flex-col gap-(--umc-spacing-gap-32)">
        <RecruitingPageHeader
          description={PAGE_DESCRIPTION}
          title="모집 목록 보기"
        />
        <NoticeListContent />
      </div>
    </div>
  )
}

function NoticeListContent() {
  const chapters = useQuery(noticeChaptersQuery())

  if (chapters.isError) {
    return (
      <NoticeListLoadError
        error={chapters.error}
        isRetrying={chapters.isRefetching}
        onRetry={() => chapters.refetch()}
      />
    )
  }
  if (!chapters.data) return <NoticeListLoading />
  return <NoticeChapterList chapters={chapters.data} />
}

function NoticeChapterList({
  chapters,
}: {
  chapters: readonly AdminNoticeChapter[]
}) {
  const { viewer } = Route.useRouteContext()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const [openedNotice, setOpenedNotice] = useState<AdminNoticeSummary | null>(
    null,
  )
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [confirmTarget, setConfirmTarget] =
    useState<NoticeConfirmTarget | null>(null)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const { closeNotice, deleteNotice } = useNoticeActions()

  const showsChapterTabs = getNoticeListScope(viewer) === "all-chapters"
  const selectedChapter = showsChapterTabs
    ? chapters.find(({ chapterId }) => chapterId === search.chapter)
    : undefined
  const visibleChapters = selectedChapter ? [selectedChapter] : chapters

  const selectTab = (tab: string) =>
    navigate({
      search: { chapter: tab === ALL_CHAPTERS_TAB ? undefined : tab },
      replace: true,
      resetScroll: false,
    })

  const openNotice = (notice: AdminNoticeSummary) => {
    setOpenedNotice(notice)
    setIsDetailOpen(true)
  }

  const handleNoticeAction = (
    action: NoticeAction,
    notice: AdminNoticeSummary,
  ) => {
    if (action === "edit") {
      void navigate({ to: QUESTIONS_PATH })
      return
    }
    setConfirmTarget({ kind: action, notice })
    setIsConfirmOpen(true)
  }

  const confirmNoticeAction = ({ kind, notice }: NoticeConfirmTarget) =>
    void (kind === "close" ? closeNotice(notice) : deleteNotice(notice))

  return (
    <div className="flex flex-col gap-7">
      {showsChapterTabs && (
        <SegmentedControl
          aria-label="지부"
          items={[
            { value: ALL_CHAPTERS_TAB, label: "전체" },
            ...chapters.map(({ chapterId, chapterName }) => ({
              value: chapterId,
              label: chapterName,
            })),
          ]}
          onValueChange={selectTab}
          value={selectedChapter?.chapterId ?? ALL_CHAPTERS_TAB}
        />
      )}
      {visibleChapters.map((chapter) => (
        <NoticeChapterSection
          canManageNotice={({ schoolId }) => canManageNotice(viewer, schoolId)}
          chapter={chapter}
          key={chapter.chapterId}
          onNoticeAction={handleNoticeAction}
          onOpenNotice={openNotice}
        />
      ))}
      <NoticeDetailPanel
        notice={openedNotice}
        onOpenChange={setIsDetailOpen}
        open={isDetailOpen}
      />
      <NoticeConfirmDialog
        onConfirm={confirmNoticeAction}
        onOpenChange={setIsConfirmOpen}
        open={isConfirmOpen}
        target={confirmTarget}
      />
    </div>
  )
}
