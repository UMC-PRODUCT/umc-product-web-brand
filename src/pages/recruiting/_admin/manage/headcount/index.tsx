import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { WarningIcon } from "@umc-product/icons"
import { Button, SegmentedControl, useToast } from "@umc-product/react"
import { useRef, useState } from "react"
import { z } from "zod"

import { getServerErrorMessage } from "@/api/errors"
import { myInfoQuery } from "@/api/member.queries"
import { formatGenerationTitle } from "@/components/recruiting/adminNavigation"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { withTopicParticle } from "@/utils/topicParticle"

import { headcountOverviewQuery } from "./-api/headcount.queries"
import { type HeadcountOverview } from "./-api/headcountOverview"
import { useAutoAssignQuotas } from "./-api/useAutoAssignQuotas"
import { useSaveQuotas } from "./-api/useSaveQuotas"
import { ApplicantSummaryCard } from "./-components/ApplicantSummaryCard"
import { AutoAssignDialog } from "./-components/AutoAssignDialog"
import { ChapterQuotaList } from "./-components/ChapterQuotaList"
import { formatCount } from "./-components/HeadcountValue"
import { type QuotaCellKey } from "./-components/headcountTypes"
import { QuotaActions, QuotaSection } from "./-components/QuotaSection"
import {
  getNewlyExceededLimit,
  type QuotaLimit,
} from "./-components/quotaCalculation"
import { SectionCard } from "./-components/SectionCard"
import { useQuotaDraft } from "./-components/useQuotaDraft"

const ALL_CHAPTERS_TAB = "all"
const QUOTA_SAVED_MESSAGE = "변경한 TO가 저장되었어요."
const QUOTA_SAVE_FAILED_MESSAGE = "TO를 저장하지 못했어요. 다시 시도해 주세요."
const AUTO_ASSIGN_STARTED_MESSAGE = "모집 인원 자동 배정이 시작되었어요."
const AUTO_ASSIGN_FAILED_MESSAGE =
  "자동 배정안을 계산하지 못했어요. 다시 시도해 주세요."
const QUOTA_DESCRIPTION =
  "자유롭게 논의 후 TO를 수정하고, 저장 버튼을 눌러 저장하세요."
const PAGE_DESCRIPTION = "지원 현황을 보며 학교별 모집 인원을 확정해요."
const NO_CURRENT_GENERATION_MESSAGE = "현재 기수 정보를 찾지 못했어요."
const LOADING_MESSAGE = "모집 인원을 불러오고 있어요."
const LOAD_FAILED_MESSAGE = "모집 인원을 불러오지 못했어요."

function quotaLimitMessage({ partLabel, assignable }: QuotaLimit) {
  return `현재 ${withTopicParticle(partLabel)} ${formatCount(assignable)}명까지만 배정할 수 있어요.`
}

const headcountSearchSchema = z.object({
  chapter: z
    .union([z.string(), z.number()])
    .transform(String)
    .optional()
    .catch(undefined),
})

export const Route = createFileRoute("/recruiting/_admin/manage/headcount/")({
  validateSearch: (search: Record<string, unknown>) =>
    headcountSearchSchema.parse(search),
  component: HeadcountPage,
})

function HeadcountPage() {
  const { data: me } = useQuery(myInfoQuery())
  const currentGeneration = me?.currentGisuMemberInfo

  return (
    <div className="px-(--umc-spacing-padding-32) pt-(--umc-spacing-padding-48) pb-[80px]">
      <div className="flex max-w-[1052px] flex-col gap-(--umc-spacing-gap-32)">
        <RecruitingPageHeader
          description={PAGE_DESCRIPTION}
          title="모집 인원 계산"
        />
        <div className="flex flex-col gap-7">
          {currentGeneration ? (
            <HeadcountContent
              generationTitle={formatGenerationTitle(
                currentGeneration.generation,
              )}
              gisuId={currentGeneration.gisuId}
              key={currentGeneration.gisuId}
            />
          ) : (
            <StatusCard message={NO_CURRENT_GENERATION_MESSAGE} role="alert" />
          )}
        </div>
      </div>
    </div>
  )
}

interface HeadcountContentProps {
  gisuId: string
  generationTitle: string
}

function HeadcountContent({ gisuId, generationTitle }: HeadcountContentProps) {
  const { data, error, refetch, isRefetching } = useQuery(
    headcountOverviewQuery(gisuId),
  )

  if (data) {
    return (
      <HeadcountEditor
        generationTitle={generationTitle}
        gisuId={gisuId}
        overview={data}
      />
    )
  }
  if (error) {
    return (
      <LoadErrorCard
        isRetrying={isRefetching}
        message={getServerErrorMessage(error) ?? LOAD_FAILED_MESSAGE}
        onRetry={() => refetch()}
      />
    )
  }
  return <StatusCard message={LOADING_MESSAGE} role="status" />
}

interface StatusCardProps {
  message: string
  role: "status" | "alert"
}

function StatusCard({ message, role }: StatusCardProps) {
  return (
    <SectionCard className="py-20 text-center">
      <p className="text-body-3-medium text-teal-grey-600" role={role}>
        {message}
      </p>
    </SectionCard>
  )
}

interface LoadErrorCardProps {
  message: string
  isRetrying: boolean
  onRetry: () => void
}

function LoadErrorCard({ message, isRetrying, onRetry }: LoadErrorCardProps) {
  return (
    <SectionCard className="flex flex-col items-center gap-4 py-20 text-center">
      <p className="text-body-3-medium text-teal-grey-600" role="alert">
        {message}
      </p>
      <Button color="white" isLoading={isRetrying} onClick={onRetry} size="xs">
        다시 시도
      </Button>
    </SectionCard>
  )
}

interface HeadcountEditorProps {
  gisuId: string
  overview: HeadcountOverview
  generationTitle: string
}

function HeadcountEditor({
  gisuId,
  overview,
  generationTitle,
}: HeadcountEditorProps) {
  const toast = useToast()
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const draft = useQuotaDraft(overview)
  const { chapters } = draft
  const [isAutoAssignDialogOpen, setIsAutoAssignDialogOpen] = useState(false)
  const limitToastIdRef = useRef<string | null>(null)
  const showErrorToast = (error: unknown, fallbackMessage: string) => {
    toast.show({
      message: getServerErrorMessage(error) ?? fallbackMessage,
      color: "error",
      icon: <WarningIcon weight="fill" />,
    })
  }
  const saveQuotas = useSaveQuotas(gisuId, {
    onSaved: (savedChapters) => {
      draft.markSaved(savedChapters)
      toast.show({ message: QUOTA_SAVED_MESSAGE })
    },
    onFailed: (error) => showErrorToast(error, QUOTA_SAVE_FAILED_MESSAGE),
  })
  const autoAssignQuotas = useAutoAssignQuotas(gisuId)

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
        heading: generationTitle,
        applicantTitle: "전체 지원자 현황",
        applicants: overview.applicants,
        chapters,
      }

  const canAutoAssign =
    view.chapters.length > 0 &&
    view.chapters.every(({ chapterId }) =>
      overview.autoAssignableChapterIds.includes(chapterId),
    )

  const isAutoAssigning = autoAssignQuotas.isPending

  const isSchoolEditable = (_chapterId: string, schoolId: string) =>
    !isAutoAssigning && overview.editableSchoolIds.includes(schoolId)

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

  const showLimitToast = (limit: QuotaLimit) => {
    if (limitToastIdRef.current) toast.close(limitToastIdRef.current)
    limitToastIdRef.current = toast.show({
      message: quotaLimitMessage(limit),
      color: "error",
      icon: <WarningIcon weight="fill" />,
    })
  }

  const changeQuota = (
    chapterId: string,
    cell: QuotaCellKey,
    quota: number,
  ) => {
    const chapter = chapters.find((item) => item.chapterId === chapterId)
    const exceededLimit = chapter && getNewlyExceededLimit(chapter, cell, quota)
    draft.changeQuota(chapterId, cell, quota)
    if (exceededLimit) showLimitToast(exceededLimit)
  }

  const applyAutoAssign = () => {
    const chapterId = selectedChapter ? selectedChapter.chapterId : null
    autoAssignQuotas.mutate(chapterId, {
      onSuccess: (assignedChapters) => {
        draft.applyAutoAssignment(assignedChapters)
        toast.show({ message: AUTO_ASSIGN_STARTED_MESSAGE })
      },
      onError: (error) => showErrorToast(error, AUTO_ASSIGN_FAILED_MESSAGE),
    })
  }

  const requestAutoAssign = () => {
    if (view.chapters.some(({ status }) => status === "manual")) {
      setIsAutoAssignDialogOpen(true)
      return
    }
    applyAutoAssign()
  }

  const save = () => {
    saveQuotas.mutate({ chapters, base: draft.base })
  }

  return (
    <>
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
            updatedAt={overview.applicantsAggregatedAt}
          />
          <QuotaSection
            actions={
              <QuotaActions
                canAutoAssign={canAutoAssign}
                canSave={draft.canSave}
                isAutoAssigning={isAutoAssigning}
                isSaving={saveQuotas.isPending}
                onAutoAssign={requestAutoAssign}
                onSave={save}
              />
            }
            description={QUOTA_DESCRIPTION}
          >
            <ChapterQuotaList
              chapters={view.chapters}
              isCellInvalid={draft.isCellInvalid}
              isRowEditable={isSchoolEditable}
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
    </>
  )
}
