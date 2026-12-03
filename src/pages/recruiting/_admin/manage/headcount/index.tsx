import { createFileRoute } from "@tanstack/react-router"
import { SegmentedControl, useToast } from "@umc-product/react"
import { useState } from "react"
import { z } from "zod"

import { ApplicantSummaryCard } from "./-components/ApplicantSummaryCard"
import { AutoAssignDialog } from "./-components/AutoAssignDialog"
import { ChapterQuotaList } from "./-components/ChapterQuotaList"
import {
  type ChapterQuota,
  type QuotaCellKey,
} from "./-components/headcountTypes"
import { QuotaActions, QuotaSection } from "./-components/QuotaSection"
import {
  SAMPLE_ALL_APPLICANTS,
  SAMPLE_APPLICANTS_UPDATED_AT,
  SAMPLE_CHAPTERS,
  SAMPLE_GENERATION_LABEL,
} from "./-data/sampleHeadcount"

const ALL_CHAPTERS_TAB = "all"
const QUOTA_SAVED_MESSAGE = "변경한 TO가 저장되었어요."
const QUOTA_DESCRIPTION =
  "자유롭게 논의 후 TO를 수정하고, 저장 버튼을 눌러 저장하세요."

const headcountSearchSchema = z.object({
  chapter: z.string().optional().catch(undefined),
})

export const Route = createFileRoute("/recruiting/_admin/manage/headcount/")({
  validateSearch: (search: Record<string, unknown>) =>
    headcountSearchSchema.parse(search),
  component: HeadcountPage,
})

function HeadcountPage() {
  const toast = useToast()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const [chapters, setChapters] = useState(SAMPLE_CHAPTERS)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isAutoAssignDialogOpen, setIsAutoAssignDialogOpen] = useState(false)

  const selectedChapter = chapters.find(
    ({ chapterId }) => chapterId === search.chapter,
  )
  const view = selectedChapter
    ? {
        tab: selectedChapter.chapterId,
        heading: selectedChapter.chapterName,
        applicantTitle: "지부 지원자 현황",
        applicants: selectedChapter.parts,
        chapters: [selectedChapter],
      }
    : {
        tab: ALL_CHAPTERS_TAB,
        heading: SAMPLE_GENERATION_LABEL,
        applicantTitle: "전체 지원자 현황",
        applicants: SAMPLE_ALL_APPLICANTS,
        chapters,
      }

  const chapterTabs = [
    { value: ALL_CHAPTERS_TAB, label: "전체" },
    ...chapters.map(({ chapterId, chapterName }) => ({
      value: chapterId,
      label: chapterName,
    })),
  ]

  const selectTab = (tab: string) =>
    navigate({
      search: { chapter: tab === ALL_CHAPTERS_TAB ? undefined : tab },
      replace: true,
      resetScroll: false,
    })

  const updateChapters = (
    chapterIds: readonly string[],
    update: (chapter: ChapterQuota) => ChapterQuota,
  ) =>
    setChapters((current) =>
      current.map((chapter) =>
        chapterIds.includes(chapter.chapterId) ? update(chapter) : chapter,
      ),
    )

  const changeQuota = (
    chapterId: string,
    cell: QuotaCellKey,
    quota: number,
  ) => {
    updateChapters([chapterId], (chapter) => ({
      ...chapter,
      status: "manual",
      rows: chapter.rows.map((row) =>
        row.schoolId === cell.schoolId
          ? {
              ...row,
              quotaByPart: { ...row.quotaByPart, [cell.partId]: quota },
            }
          : row,
      ),
    }))
    setHasUnsavedChanges(true)
  }

  const applyAutoAssign = () => {
    updateChapters(
      view.chapters.map(({ chapterId }) => chapterId),
      (chapter) => ({ ...chapter, status: "auto" }),
    )
    setHasUnsavedChanges(true)
  }

  const requestAutoAssign = () => {
    if (view.chapters.some(({ status }) => status === "manual")) {
      setIsAutoAssignDialogOpen(true)
      return
    }
    applyAutoAssign()
  }

  const save = () => {
    setHasUnsavedChanges(false)
    toast.show({ message: QUOTA_SAVED_MESSAGE })
  }

  return (
    <div className="mx-auto flex max-w-[1052px] flex-col gap-7 px-4 py-12">
      <h1 className="sr-only">모집 인원 계산</h1>
      <SegmentedControl
        aria-label="지부"
        items={chapterTabs}
        onValueChange={selectTab}
        value={view.tab}
      />
      <div className="flex flex-col gap-3">
        <h2 className="px-4 text-heading-3-semibold text-teal-800">
          {view.heading}
        </h2>
        <div className="flex flex-col gap-4">
          <ApplicantSummaryCard
            counts={view.applicants}
            title={view.applicantTitle}
            updatedAt={SAMPLE_APPLICANTS_UPDATED_AT}
          />
          <QuotaSection
            actions={
              <QuotaActions
                canAutoAssign
                canSave={hasUnsavedChanges}
                onAutoAssign={requestAutoAssign}
                onSave={save}
              />
            }
            description={QUOTA_DESCRIPTION}
          >
            <ChapterQuotaList
              chapters={view.chapters}
              isRowEditable={() => true}
              onQuotaChange={changeQuota}
            />
          </QuotaSection>
        </div>
      </div>
      <AutoAssignDialog
        onConfirm={applyAutoAssign}
        onOpenChange={setIsAutoAssignDialogOpen}
        open={isAutoAssignDialogOpen}
      />
    </div>
  )
}
