import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { SegmentedControl } from "@umc-product/react"
import { useState } from "react"

import { selectChallengerRoleId } from "@/api/challengerRole"
import { myInfoQuery } from "@/api/member.queries"
import { type MyInfo } from "@/api/member.types"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { getSettingsAccess } from "@/pages/recruiting/-permission/permission"

import {
  curriculumCardsQuery,
  curriculumListQuery,
} from "./-api/curriculum.queries"
import { findCurriculumId } from "./-api/curriculumCards"
import { CurriculumBoard } from "./-components/CurriculumBoard"
import { CurriculumLoadError } from "./-components/CurriculumLoadError"
import {
  CURRICULUM_PARTS,
  type CurriculumPart,
} from "./-components/curriculumParts"
import { type Curriculum } from "./-components/curriculumTypes"

const NO_CURRICULUMS: readonly Curriculum[] = []
const PAGE_DESCRIPTION = "파트와 트랙별 스터디 커리큘럼을 정해요."

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/curriculum/",
)({
  component: CurriculumPage,
})

function CurriculumPage() {
  const { viewer } = Route.useRouteContext()
  const { generationId: gisuId } = Route.useParams()
  const { data: me } = useQuery(myInfoQuery())
  const canEdit = getSettingsAccess(viewer, "curriculum") === "edit"

  return (
    <div className="pt-(--umc-spacing-padding-48) pr-[60px] pb-[80px] pl-(--umc-spacing-padding-32)">
      <CurriculumView canEdit={canEdit} gisuId={gisuId} key={gisuId} me={me} />
    </div>
  )
}

interface CurriculumViewProps {
  gisuId: string
  me: MyInfo | undefined
  canEdit: boolean
}

function CurriculumView({ gisuId, me, canEdit }: CurriculumViewProps) {
  const [isEditingWorkbook, setIsEditingWorkbook] = useState(false)

  return (
    <div className="flex max-w-[1132px] flex-col gap-(--umc-spacing-gap-32)">
      {!isEditingWorkbook && (
        <RecruitingPageHeader description={PAGE_DESCRIPTION} title="커리큘럼" />
      )}
      {me && (
        <CurriculumContent
          canEdit={canEdit}
          challengerRoleId={selectChallengerRoleId(me, gisuId)}
          gisuId={gisuId}
          isEditingWorkbook={isEditingWorkbook}
          onWorkbookEditorChange={setIsEditingWorkbook}
        />
      )}
    </div>
  )
}

interface CurriculumContentProps {
  gisuId: string
  challengerRoleId: string | null
  canEdit: boolean
  isEditingWorkbook: boolean
  onWorkbookEditorChange: (isOpen: boolean) => void
}

function CurriculumContent({
  gisuId,
  challengerRoleId,
  canEdit,
  isEditingWorkbook,
  onWorkbookEditorChange,
}: CurriculumContentProps) {
  const [part, setPart] = useState<CurriculumPart>("pm")
  const list = useQuery(curriculumListQuery(gisuId, challengerRoleId))

  return (
    <div className="flex flex-col gap-4">
      {!isEditingWorkbook && (
        <SegmentedControl
          aria-label="파트"
          items={CURRICULUM_PARTS}
          onValueChange={setPart}
          value={part}
        />
      )}
      {list.isLoadingError ? (
        <CurriculumLoadError
          error={list.error}
          isRetrying={list.isRefetching}
          onRetry={() => list.refetch()}
        />
      ) : (
        CURRICULUM_PARTS.map(({ value, label }) => (
          <div hidden={value !== part} key={value}>
            <PartCurriculumBoard
              canEdit={canEdit}
              challengerRoleId={challengerRoleId}
              curriculumId={
                list.data ? findCurriculumId(list.data, value) : null
              }
              gisuId={gisuId}
              isListLoading={list.isPending}
              onWorkbookEditorChange={onWorkbookEditorChange}
              partLabel={label}
            />
          </div>
        ))
      )}
    </div>
  )
}

interface PartCurriculumBoardProps {
  gisuId: string
  challengerRoleId: string | null
  curriculumId: string | null
  isListLoading: boolean
  partLabel: string
  canEdit: boolean
  onWorkbookEditorChange: (isOpen: boolean) => void
}

function PartCurriculumBoard({
  gisuId,
  challengerRoleId,
  curriculumId,
  isListLoading,
  partLabel,
  canEdit,
  onWorkbookEditorChange,
}: PartCurriculumBoardProps) {
  const cards = useQuery(
    curriculumCardsQuery(gisuId, challengerRoleId, curriculumId),
  )
  const [savedCurriculums, setSavedCurriculums] = useState<Curriculum[] | null>(
    null,
  )

  if (cards.isLoadingError) {
    return (
      <CurriculumLoadError
        error={cards.error}
        isRetrying={cards.isRefetching}
        onRetry={() => cards.refetch()}
      />
    )
  }
  return (
    <CurriculumBoard
      canEdit={canEdit}
      curriculums={savedCurriculums ?? cards.data ?? NO_CURRICULUMS}
      isLoading={isListLoading || cards.isLoading}
      onSave={setSavedCurriculums}
      onWorkbookEditorChange={onWorkbookEditorChange}
      partLabel={partLabel}
    />
  )
}
