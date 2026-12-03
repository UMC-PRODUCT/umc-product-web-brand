import { createFileRoute } from "@tanstack/react-router"
import { useToast } from "@umc-product/react"
import { useState } from "react"

import { ApplicantSummaryCard } from "./-components/ApplicantSummaryCard"
import { AutoAssignDialog } from "./-components/AutoAssignDialog"
import {
  type AssignmentStatus,
  type QuotaCellKey,
} from "./-components/headcountTypes"
import { QuotaActions, QuotaSection } from "./-components/QuotaSection"
import { QuotaStatusBar } from "./-components/QuotaStatusBar"
import { QuotaTable } from "./-components/QuotaTable"
import {
  SAMPLE_APPLICANTS_UPDATED_AT,
  SAMPLE_CHAPTER_NAME,
  SAMPLE_CHAPTER_TOTAL,
  SAMPLE_PART_APPLICANTS,
  SAMPLE_QUOTA_UPDATED_AT,
  SAMPLE_REMAINDER,
  SAMPLE_SCHOOL_ROWS,
} from "./-data/sampleHeadcount"

const QUOTA_SAVED_MESSAGE = "변경한 TO가 저장되었어요."

export const Route = createFileRoute("/recruiting/_admin/manage/headcount/")({
  component: HeadcountPage,
})

function HeadcountPage() {
  const toast = useToast()
  const [rows, setRows] = useState(SAMPLE_SCHOOL_ROWS)
  const [status, setStatus] = useState<AssignmentStatus>("auto")
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [isAutoAssignDialogOpen, setIsAutoAssignDialogOpen] = useState(false)

  const changeQuota = (cell: QuotaCellKey, quota: number) => {
    setRows((current) =>
      current.map((row) =>
        row.schoolId === cell.schoolId
          ? {
              ...row,
              quotaByPart: { ...row.quotaByPart, [cell.partId]: quota },
            }
          : row,
      ),
    )
    setStatus("manual")
    setHasUnsavedChanges(true)
  }

  const applyAutoAssign = () => {
    setStatus("auto")
    setHasUnsavedChanges(true)
  }

  const requestAutoAssign = () => {
    if (status === "manual") {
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
    <div className="mx-auto flex max-w-[1052px] flex-col gap-4 px-4 py-12">
      <h1 className="sr-only">모집 인원 계산</h1>
      <ApplicantSummaryCard
        counts={SAMPLE_PART_APPLICANTS}
        title="지부 지원자 현황"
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
        description="자유롭게 논의 후 TO를 수정하고, 저장 버튼을 눌러 저장하세요."
      >
        <div className="flex flex-col gap-2">
          <QuotaStatusBar status={status} updatedAt={SAMPLE_QUOTA_UPDATED_AT} />
          <QuotaTable
            chapterName={SAMPLE_CHAPTER_NAME}
            chapterTotal={SAMPLE_CHAPTER_TOTAL}
            isRowEditable={() => true}
            onQuotaChange={changeQuota}
            parts={SAMPLE_PART_APPLICANTS}
            remainder={SAMPLE_REMAINDER}
            rows={rows}
            schoolCount={rows.length}
          />
        </div>
      </QuotaSection>
      <AutoAssignDialog
        onConfirm={applyAutoAssign}
        onOpenChange={setIsAutoAssignDialogOpen}
        open={isAutoAssignDialogOpen}
      />
    </div>
  )
}
