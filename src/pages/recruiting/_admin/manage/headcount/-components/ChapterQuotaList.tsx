import { type ChapterQuota, type QuotaCellKey } from "./headcountTypes"
import { QuotaStatusBar } from "./QuotaStatusBar"
import { QuotaTable } from "./QuotaTable"

interface ChapterQuotaListProps {
  chapters: readonly ChapterQuota[]
  isRowEditable?: (chapterId: string, schoolId: string) => boolean
  isCellInvalid?: (chapterId: string, cell: QuotaCellKey) => boolean
  onQuotaChange?: (chapterId: string, cell: QuotaCellKey, quota: number) => void
}

export function ChapterQuotaList({
  chapters,
  isRowEditable,
  isCellInvalid,
  onQuotaChange,
}: ChapterQuotaListProps) {
  return (
    <div className="flex flex-col gap-10">
      {chapters.map((chapter) => (
        <section
          aria-label={`${chapter.chapterName} 지부`}
          className="flex flex-col gap-2"
          key={chapter.chapterId}
        >
          <QuotaStatusBar
            status={chapter.status}
            updatedAt={chapter.updatedAt}
          />
          <QuotaTable
            chapterName={chapter.chapterName}
            isCellInvalid={
              isCellInvalid &&
              ((cell) => isCellInvalid(chapter.chapterId, cell))
            }
            isRowEditable={
              isRowEditable &&
              ((schoolId) => isRowEditable(chapter.chapterId, schoolId))
            }
            onQuotaChange={
              onQuotaChange &&
              ((cell, quota) => onQuotaChange(chapter.chapterId, cell, quota))
            }
            parts={chapter.parts}
            rows={chapter.rows}
            schoolCount={chapter.rows.length}
          />
        </section>
      ))}
    </div>
  )
}
