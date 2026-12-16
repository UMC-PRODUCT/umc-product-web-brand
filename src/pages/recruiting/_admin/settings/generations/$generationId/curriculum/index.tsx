import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { SegmentedControl } from "@umc-product/react"
import { useState } from "react"

import { selectChallengerRoleId } from "@/api/challengerRole"
import {
  generationDetailQuery,
  selectGenerationDetailRoleId,
} from "@/api/generation.queries"
import { type GenerationActivityPart } from "@/api/generation.types"
import { myInfoQuery } from "@/api/member.queries"
import { type MyInfo } from "@/api/member.types"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

import { partCurriculumQuery } from "./-api/curriculum.queries"
import { toCurriculums } from "./-api/curriculumModel"
import { CurriculumCardSkeleton } from "./-components/CurriculumCard"
import { CurriculumEditor } from "./-components/CurriculumEditor"
import { CurriculumLoadError } from "./-components/CurriculumLoadError"
import {
  CurriculumReadOnlyList,
  EmptyCurriculum,
} from "./-components/CurriculumReadOnlyList"
import { CurriculumTimestamp } from "./-components/CurriculumTimestamp"

const PAGE_DESCRIPTION = "파트와 트랙별 스터디 커리큘럼을 정해요."
const SKELETON_KEYS = ["first", "second", "third"] as const

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/curriculum/",
)({
  component: CurriculumPage,
})

function CurriculumPage() {
  const { generationId: gisuId } = Route.useParams()
  const { data: me } = useQuery(myInfoQuery())

  return (
    <div className="pt-(--umc-spacing-padding-48) pr-[60px] pb-[80px] pl-(--umc-spacing-padding-32)">
      <CurriculumView gisuId={gisuId} key={gisuId} me={me} />
    </div>
  )
}

interface CurriculumViewProps {
  gisuId: string
  me: MyInfo | undefined
}

function CurriculumView({ gisuId, me }: CurriculumViewProps) {
  const [isEditingWorkbook, setIsEditingWorkbook] = useState(false)

  return (
    <div className="flex max-w-[1132px] flex-col gap-(--umc-spacing-gap-32)">
      {!isEditingWorkbook && (
        <RecruitingPageHeader description={PAGE_DESCRIPTION} title="커리큘럼" />
      )}
      {me ? (
        <CurriculumParts
          challengerRoleId={selectChallengerRoleId(me, gisuId)}
          detailRoleId={selectGenerationDetailRoleId(me, gisuId)}
          gisuId={gisuId}
          isEditingWorkbook={isEditingWorkbook}
          onWorkbookEditorChange={setIsEditingWorkbook}
        />
      ) : (
        <CurriculumSkeleton />
      )}
    </div>
  )
}

function CurriculumSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {SKELETON_KEYS.map((key) => (
        <CurriculumCardSkeleton key={key} />
      ))}
    </div>
  )
}

interface CurriculumPartsProps {
  gisuId: string
  challengerRoleId: string | null
  detailRoleId: string | null
  isEditingWorkbook: boolean
  onWorkbookEditorChange: (isOpen: boolean) => void
}

function CurriculumParts({
  gisuId,
  challengerRoleId,
  detailRoleId,
  isEditingWorkbook,
  onWorkbookEditorChange,
}: CurriculumPartsProps) {
  const detail = useQuery(generationDetailQuery(gisuId, detailRoleId))
  const parts = detail.data?.parts ?? []
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null)
  const partId = selectedPartId ?? parts[0]?.partId ?? null

  if (detail.isPending) return <CurriculumSkeleton />
  if (detail.isLoadingError) {
    return (
      <CurriculumLoadError
        error={detail.error}
        isRetrying={detail.isRefetching}
        onRetry={() => detail.refetch()}
      />
    )
  }
  if (partId === null) return <EmptyCurriculum />

  return (
    <div className="flex flex-col gap-8">
      {!isEditingWorkbook && (
        <div className="flex flex-col items-end gap-2">
          <PartUpdatedAt
            challengerRoleId={challengerRoleId}
            gisuId={gisuId}
            partId={partId}
          />
          <SegmentedControl
            aria-label="파트"
            className="w-full"
            items={parts.map(({ partId: value, name }) => ({
              value,
              label: name,
            }))}
            onValueChange={setSelectedPartId}
            value={partId}
          />
        </div>
      )}
      {parts.map((part) => (
        <div hidden={part.partId !== partId} key={part.partId}>
          <PartCurriculum
            challengerRoleId={challengerRoleId}
            gisuId={gisuId}
            onWorkbookEditorChange={onWorkbookEditorChange}
            part={part}
          />
        </div>
      ))}
    </div>
  )
}

interface PartUpdatedAtProps {
  gisuId: string
  challengerRoleId: string | null
  partId: string
}

function PartUpdatedAt({
  gisuId,
  challengerRoleId,
  partId,
}: PartUpdatedAtProps) {
  const { data } = useQuery(
    partCurriculumQuery(gisuId, challengerRoleId, partId),
  )
  if (!data?.updatedAt) return null
  return (
    <div className="pr-2">
      <CurriculumTimestamp label="최근 수정" value={data.updatedAt} />
    </div>
  )
}

interface PartCurriculumProps {
  gisuId: string
  challengerRoleId: string | null
  part: GenerationActivityPart
  onWorkbookEditorChange: (isOpen: boolean) => void
}

function PartCurriculum({
  gisuId,
  challengerRoleId,
  part,
  onWorkbookEditorChange,
}: PartCurriculumProps) {
  const query = useQuery(
    partCurriculumQuery(gisuId, challengerRoleId, part.partId),
  )
  const [editorVersion, setEditorVersion] = useState(0)

  if (query.isPending) return <CurriculumSkeleton />
  if (query.isLoadingError) {
    return (
      <CurriculumLoadError
        error={query.error}
        isRetrying={query.isRefetching}
        onRetry={() => query.refetch()}
      />
    )
  }
  if (!query.data.canEdit) {
    return (
      <CurriculumReadOnlyList
        curriculums={toCurriculums(query.data.curriculums)}
      />
    )
  }

  const reloadAfterConflict = async () => {
    await query.refetch()
    setEditorVersion((version) => version + 1)
  }

  return (
    <CurriculumEditor
      challengerRoleId={challengerRoleId}
      gisuId={gisuId}
      initial={query.data}
      key={editorVersion}
      onConflict={() => void reloadAfterConflict()}
      onWorkbookEditorChange={onWorkbookEditorChange}
      partId={part.partId}
      partLabel={part.name}
    />
  )
}
