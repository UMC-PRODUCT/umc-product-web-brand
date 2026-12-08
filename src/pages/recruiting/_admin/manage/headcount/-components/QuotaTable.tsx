import { cn } from "@/utils/cn"

import { HeadcountValue } from "./HeadcountValue"
import {
  type PartApplicantCount,
  type QuotaCellKey,
  type QuotaSummary,
  type SchoolQuotaRow,
} from "./headcountTypes"
import { QuotaCell } from "./QuotaCell"
import { summarizeQuota, sumSchoolQuota } from "./quotaCalculation"

const ROW_HEADER_WIDTH_PX = 170
const PART_MIN_WIDTH_PX = 170
const TOTAL_WIDTH_PX = 134
const EMPTY_BODY_HEIGHT_PX = 220

export const EMPTY_CHAPTER_MESSAGE = "현재 TO를 정할 지원자가 없어요."
export const NO_APPLICANTS_MESSAGE = "현재 TO를 정할 지원자가 없어요."

const STICKY_ROW_HEADER = "sticky left-0 z-10"
const SUMMARY_NUMBER = "text-heading-4-semibold text-teal-600"
const SUMMARY_UNIT = "text-title-3-medium text-teal-grey-400"
const REMAINDER_TEXT = "text-yellow-500"

interface QuotaTableProps {
  chapterName: string
  schoolCount: number
  parts: readonly PartApplicantCount[]
  rows: readonly SchoolQuotaRow[]
  isRowEditable?: (schoolId: string) => boolean
  isCellInvalid?: (cell: QuotaCellKey) => boolean
  onQuotaChange?: (cell: QuotaCellKey, quota: number) => void
}

export function QuotaTable({
  chapterName,
  schoolCount,
  parts,
  rows,
  isRowEditable = () => false,
  isCellInvalid = () => false,
  onQuotaChange,
}: QuotaTableProps) {
  const hasNoApplicants = parts.every(
    ({ applicantCount }) => applicantCount === 0,
  )
  const isEmpty = rows.length === 0 || hasNoApplicants
  const { remainder, chapterTotal } = summarizeQuota(parts, rows)
  const minWidth =
    ROW_HEADER_WIDTH_PX +
    parts.length * PART_MIN_WIDTH_PX +
    (isEmpty ? 0 : TOTAL_WIDTH_PX)

  return (
    <div
      className="relative w-full overflow-x-auto rounded-lg"
      style={{ scrollPaddingLeft: ROW_HEADER_WIDTH_PX }}
    >
      <table
        className="w-full table-fixed border-separate border-spacing-px bg-teal-grey-200 text-center"
        style={{ minWidth }}
      >
        <caption className="sr-only">
          {`${chapterName} 지부 학교별 파트 모집 인원`}
        </caption>
        <colgroup>
          <col style={{ width: ROW_HEADER_WIDTH_PX }} />
          {parts.map((part) => (
            <col key={part.partId} />
          ))}
          {!isEmpty && <col style={{ width: TOTAL_WIDTH_PX }} />}
        </colgroup>
        <thead>
          <tr className="h-[88px]">
            <ChapterHeaderCell
              chapterName={chapterName}
              schoolCount={schoolCount}
            />
            {parts.map((part) => (
              <PartHeaderCell key={part.partId} part={part} />
            ))}
            {!isEmpty && (
              <th
                className="bg-teal-grey-100 text-heading-4-semibold text-teal-grey-800"
                scope="col"
              >
                합계 인원
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {isEmpty ? (
            <tr>
              <td
                className="bg-white text-body-3-medium text-teal-grey-400"
                colSpan={parts.length + 1}
                style={{ height: EMPTY_BODY_HEIGHT_PX }}
              >
                {EMPTY_CHAPTER_MESSAGE}
              </td>
            </tr>
          ) : (
            <>
              {rows.map((row) => (
                <SchoolRow
                  editable={isRowEditable(row.schoolId)}
                  isCellInvalid={isCellInvalid}
                  key={row.schoolId}
                  onQuotaChange={onQuotaChange}
                  parts={parts}
                  row={row}
                />
              ))}
              <RemainderRow parts={parts} remainder={remainder} />
              <ChapterTotalRow chapterTotal={chapterTotal} parts={parts} />
            </>
          )}
        </tbody>
      </table>
    </div>
  )
}

interface ChapterHeaderCellProps {
  chapterName: string
  schoolCount: number
}

function ChapterHeaderCell({
  chapterName,
  schoolCount,
}: ChapterHeaderCellProps) {
  return (
    <th className={cn(STICKY_ROW_HEADER, "bg-teal-50 pt-1")} scope="col">
      <span className="flex flex-col items-center gap-0.5">
        <span className="flex max-w-full items-center gap-0.5 px-2">
          <span className="max-w-[118px] truncate text-heading-4-semibold text-teal-600">
            {chapterName}
          </span>
          <span className="shrink-0 text-heading-5-medium text-teal-grey-400">
            지부
          </span>
        </span>
        <span className="text-body-3-medium text-teal-grey-400">
          {`총 ${schoolCount}개 학교`}
        </span>
      </span>
    </th>
  )
}

function PartHeaderCell({ part }: { part: PartApplicantCount }) {
  return (
    <th
      className="bg-teal-50 pt-2.5 pb-2 shadow-[inset_0_-3px_0_var(--color-teal-300)]"
      scope="col"
    >
      <span className="flex flex-col items-center gap-1">
        <span className="text-heading-4-semibold text-teal-grey-800">
          {part.label}
        </span>
        <HeadcountValue
          className="gap-px"
          count={part.applicantCount}
          numberClassName="text-body-3-medium text-teal-800"
          unitClassName="text-body-3-medium text-teal-800"
        />
      </span>
    </th>
  )
}

interface SchoolRowProps {
  row: SchoolQuotaRow
  parts: readonly PartApplicantCount[]
  editable: boolean
  isCellInvalid: (cell: QuotaCellKey) => boolean
  onQuotaChange?: (cell: QuotaCellKey, quota: number) => void
}

function SchoolRow({
  row,
  parts,
  editable,
  isCellInvalid,
  onQuotaChange,
}: SchoolRowProps) {
  return (
    <tr className="h-14">
      <th
        className={cn(
          STICKY_ROW_HEADER,
          "bg-teal-grey-50 px-2 text-heading-4-semibold text-teal-grey-800",
        )}
        scope="row"
      >
        {row.schoolName}
      </th>
      {row.hasApplicants ? (
        parts.map((part) => {
          const cell = { schoolId: row.schoolId, partId: part.partId }
          return (
            <QuotaCell
              invalid={isCellInvalid(cell)}
              key={part.partId}
              label={`${row.schoolName} ${part.label} 모집 인원`}
              onQuotaChange={
                editable && onQuotaChange
                  ? (quota) => onQuotaChange(cell, quota)
                  : undefined
              }
              quota={row.quotaByPart[part.partId] ?? 0}
            />
          )
        })
      ) : (
        <td
          className="bg-white text-body-3-medium text-teal-grey-400"
          colSpan={parts.length}
        >
          {NO_APPLICANTS_MESSAGE}
        </td>
      )}
      <td className="bg-teal-grey-75">
        <span className="flex flex-col items-center">
          <span className="text-caption-2-medium text-teal-grey-400">
            {row.schoolName}
          </span>
          <HeadcountValue
            count={sumSchoolQuota(row, parts)}
            numberClassName="text-heading-4-semibold text-teal-500"
            unitClassName={SUMMARY_UNIT}
          />
        </span>
      </td>
    </tr>
  )
}

interface RemainderRowProps {
  parts: readonly PartApplicantCount[]
  remainder: QuotaSummary
}

function RemainderRow({ parts, remainder }: RemainderRowProps) {
  return (
    <tr className="h-11">
      <th
        className={cn(
          STICKY_ROW_HEADER,
          "bg-yellow-50 text-heading-4-semibold",
          REMAINDER_TEXT,
        )}
        scope="row"
      >
        잔여
      </th>
      {parts.map((part) => {
        const count = remainder.quotaByPart[part.partId] ?? 0
        return (
          <td className="bg-teal-grey-50" key={part.partId}>
            {count === 0 ? (
              <>
                <span
                  aria-hidden="true"
                  className="text-teal-grey-700 text-title-3-medium"
                >
                  -
                </span>
                <span className="sr-only">0명</span>
              </>
            ) : (
              <HeadcountValue
                className="gap-px"
                count={count}
                numberClassName={cn("text-heading-4-semibold", REMAINDER_TEXT)}
                unitClassName={cn("text-title-3-medium", REMAINDER_TEXT)}
              />
            )}
          </td>
        )
      })}
      <td className="bg-yellow-50">
        <HeadcountValue
          count={remainder.total}
          numberClassName={cn("text-title-3-medium", REMAINDER_TEXT)}
          prefix="총"
          unitClassName={cn("text-title-3-medium", REMAINDER_TEXT)}
        />
      </td>
    </tr>
  )
}

interface ChapterTotalRowProps {
  parts: readonly PartApplicantCount[]
  chapterTotal: QuotaSummary
}

function ChapterTotalRow({ parts, chapterTotal }: ChapterTotalRowProps) {
  return (
    <tr className="h-14">
      <th
        className={cn(
          STICKY_ROW_HEADER,
          "bg-[color-mix(in_srgb,var(--color-teal-grey-200)_40%,var(--color-teal-grey-75))] text-heading-4-semibold text-teal-grey-900",
        )}
        scope="row"
      >
        지부 전체
      </th>
      {parts.map((part) => (
        <td className="bg-teal-75" key={part.partId}>
          <HeadcountValue
            count={chapterTotal.quotaByPart[part.partId] ?? 0}
            numberClassName={SUMMARY_NUMBER}
            unitClassName={SUMMARY_UNIT}
          />
        </td>
      ))}
      <td className="bg-[color-mix(in_srgb,var(--color-teal-200)_40%,var(--color-teal-75))]">
        <HeadcountValue
          count={chapterTotal.total}
          numberClassName={SUMMARY_NUMBER}
          prefix="총"
          unitClassName={SUMMARY_UNIT}
        />
      </td>
    </tr>
  )
}
