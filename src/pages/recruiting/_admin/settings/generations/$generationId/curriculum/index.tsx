import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { SegmentedControl } from "@umc-product/react"
import { useState } from "react"

import { selectChallengerRoleId } from "@/api/challengerRole"
import { myInfoQuery } from "@/api/member.queries"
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
    <div className="mx-auto flex max-w-[1132px] flex-col gap-4 px-4 py-12">
      <h1 className="sr-only">커리큘럼</h1>
      {me && (
        <CurriculumContent
          canEdit={canEdit}
          challengerRoleId={selectChallengerRoleId(me, gisuId)}
          gisuId={gisuId}
          key={gisuId}
        />
      )}
    </div>
  )
}

interface CurriculumContentProps {
  gisuId: string
  challengerRoleId: string | null
  canEdit: boolean
}

function CurriculumContent({
  gisuId,
  challengerRoleId,
  canEdit,
}: CurriculumContentProps) {
  const [part, setPart] = useState<CurriculumPart>("pm")
  const list = useQuery(curriculumListQuery(gisuId, challengerRoleId))

  return (
    <>
      <SegmentedControl
        aria-label="파트"
        items={CURRICULUM_PARTS}
        onValueChange={setPart}
        value={part}
      />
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
              partLabel={label}
            />
          </div>
        ))
      )}
    </>
  )
}

interface PartCurriculumBoardProps {
  gisuId: string
  challengerRoleId: string | null
  curriculumId: string | null
  isListLoading: boolean
  partLabel: string
  canEdit: boolean
}

function PartCurriculumBoard({
  gisuId,
  challengerRoleId,
  curriculumId,
  isListLoading,
  partLabel,
  canEdit,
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
      partLabel={partLabel}
    />
  )
}
