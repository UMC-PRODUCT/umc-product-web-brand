import { type CalendarRange } from "@umc-product/react"

import {
  isValidDate,
  isValidTime,
} from "@/pages/recruiting/_admin/settings/generations/-components/generationForm"

export interface RecruitingPeriod {
  startDate: string
  startTime: string
  endDate: string
  endTime: string
}

export interface ScheduleValues {
  documentStartDate: string
  documentStartTime: string
  documentEndDate: string
  documentEndTime: string
  documentResultDate: string
  documentResultTime: string
  interviewStartDate: string
  interviewEndDate: string
  interviewResultDate: string
  interviewResultTime: string
}

export type ScheduleField = keyof ScheduleValues

export type ScheduleDateField =
  | "documentStartDate"
  | "documentEndDate"
  | "documentResultDate"
  | "interviewStartDate"
  | "interviewEndDate"
  | "interviewResultDate"

export type ScheduleRow =
  | "documentPeriod"
  | "documentResult"
  | "interviewPeriod"
  | "interviewResult"

export interface ScheduleIssue {
  message: string
  fields: readonly ScheduleField[]
}

export type ScheduleIssues = Partial<Record<ScheduleRow, ScheduleIssue>>

export interface ScheduleCard {
  row: ScheduleRow
  title: string
  start: string
  end?: string
}

export type DisabledDateReason = "outside" | "past"

export const EMPTY_SCHEDULE: ScheduleValues = {
  documentStartDate: "",
  documentStartTime: "",
  documentEndDate: "",
  documentEndTime: "",
  documentResultDate: "",
  documentResultTime: "",
  interviewStartDate: "",
  interviewEndDate: "",
  interviewResultDate: "",
  interviewResultTime: "",
}

export const SCHEDULE_DATE_FIELDS: readonly ScheduleDateField[] = [
  "documentStartDate",
  "documentEndDate",
  "documentResultDate",
  "interviewStartDate",
  "interviewEndDate",
  "interviewResultDate",
]

export const SCHEDULE_ROWS: readonly ScheduleRow[] = [
  "documentPeriod",
  "documentResult",
  "interviewPeriod",
  "interviewResult",
]

export const ROW_FIELDS: Record<ScheduleRow, readonly ScheduleField[]> = {
  documentPeriod: [
    "documentStartDate",
    "documentStartTime",
    "documentEndDate",
    "documentEndTime",
  ],
  documentResult: ["documentResultDate", "documentResultTime"],
  interviewPeriod: ["interviewStartDate", "interviewEndDate"],
  interviewResult: ["interviewResultDate", "interviewResultTime"],
}

export const SCHEDULE_MESSAGE = {
  invalidDate: "올바른 날짜를 입력해 주세요.",
  invalidTime: "올바른 시간을 입력해 주세요.",
  outsideDate: "공식 리크루팅 기간 내의 날짜를 입력해 주세요.",
  outsideTime: "공식 리크루팅 기간 내의 시간을 입력해 주세요.",
  pastDate: "오늘 이후의 날짜를 입력해 주세요.",
  documentDays: "서류 접수 기간을 3~17일 이내로 설정해 주세요.",
  interviewDays: "면접 기간은 2~6일 이내로 설정해 주세요.",
  interviewResult: "면접 종료일 이후 6일 이내로 설정해 주세요.",
  overlap: "이미 설정된 기간과 겹쳐요.",
  missing: "작성하지 않은 항목이 있어요",
  totalDays: "전체 모집 기간이 25일을 넘을 수 없습니다.",
  outsideDateToast: "공식 리크루팅 기간 내에서 날짜를 선택해주세요",
  pastDateToast: "지난 날짜는 선택할 수 없어요",
} as const

const DOCUMENT_DAYS = { min: 3, max: 17 }
const INTERVIEW_DAYS = { min: 2, max: 6 }
const MAX_DAYS_AFTER_INTERVIEW = 6
const MAX_TOTAL_DAYS = 25
const DAY_START_TIME = "00:00"
const DAY_END_TIME = "23:59"
const DATE_TEXT_LENGTH = 10
const TIME_TEXT_LENGTH = 5
const DAY_MS = 24 * 60 * 60 * 1000

export interface ScheduleLimits {
  period: RecruitingPeriod | null
  today: string
}

interface SchedulePoint {
  dateField: ScheduleField
  timeField?: ScheduleField
  defaultTime: string
}

const POINTS = {
  documentStart: {
    dateField: "documentStartDate",
    timeField: "documentStartTime",
    defaultTime: DAY_START_TIME,
  },
  documentEnd: {
    dateField: "documentEndDate",
    timeField: "documentEndTime",
    defaultTime: DAY_END_TIME,
  },
  documentResult: {
    dateField: "documentResultDate",
    timeField: "documentResultTime",
    defaultTime: DAY_START_TIME,
  },
  interviewStart: {
    dateField: "interviewStartDate",
    defaultTime: DAY_START_TIME,
  },
  interviewEnd: { dateField: "interviewEndDate", defaultTime: DAY_END_TIME },
  interviewResult: {
    dateField: "interviewResultDate",
    timeField: "interviewResultTime",
    defaultTime: DAY_START_TIME,
  },
} as const satisfies Record<string, SchedulePoint>

function toDayNumber(date: string): number {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number)
  return Date.UTC(year, month - 1, day) / DAY_MS
}

function countDays(startDate: string, endDate: string): number {
  return toDayNumber(endDate) - toDayNumber(startDate) + 1
}

function readPoint(values: ScheduleValues, point: SchedulePoint) {
  const date = values[point.dateField]
  const time = point.timeField ? values[point.timeField] : point.defaultTime
  return { date, time }
}

function isCompletePoint(values: ScheduleValues, point: SchedulePoint) {
  const { date, time } = readPoint(values, point)
  return isValidDate(date) && isValidTime(time)
}

function toDateTime(values: ScheduleValues, point: SchedulePoint): string {
  const { date, time } = readPoint(values, point)
  return `${date} ${time}`
}

function checkPoint(
  values: ScheduleValues,
  point: SchedulePoint,
  { period, today }: ScheduleLimits,
): ScheduleIssue | null {
  const { date, time } = readPoint(values, point)
  if (date.length === DATE_TEXT_LENGTH && !isValidDate(date)) {
    return { message: SCHEDULE_MESSAGE.invalidDate, fields: [point.dateField] }
  }
  if (
    point.timeField &&
    time.length === TIME_TEXT_LENGTH &&
    !isValidTime(time)
  ) {
    return { message: SCHEDULE_MESSAGE.invalidTime, fields: [point.timeField] }
  }
  if (!isValidDate(date)) return null
  if (period && (date < period.startDate || date > period.endDate)) {
    return { message: SCHEDULE_MESSAGE.outsideDate, fields: [point.dateField] }
  }
  if (date < today) {
    return { message: SCHEDULE_MESSAGE.pastDate, fields: [point.dateField] }
  }
  if (!period) return null
  if (!point.timeField || !isValidTime(time)) return null
  const beforeStart = date === period.startDate && time < period.startTime
  const afterEnd = date === period.endDate && time > period.endTime
  if (beforeStart || afterEnd) {
    return { message: SCHEDULE_MESSAGE.outsideTime, fields: [point.timeField] }
  }
  return null
}

function firstIssue(
  ...checks: Array<() => ScheduleIssue | null>
): ScheduleIssue | null {
  for (const check of checks) {
    const issue = check()
    if (issue) return issue
  }
  return null
}

function checkDocumentPeriod(
  values: ScheduleValues,
  limits: ScheduleLimits,
): ScheduleIssue | null {
  return firstIssue(
    () => checkPoint(values, POINTS.documentStart, limits),
    () => checkPoint(values, POINTS.documentEnd, limits),
    () => {
      if (
        !isCompletePoint(values, POINTS.documentStart) ||
        !isCompletePoint(values, POINTS.documentEnd)
      ) {
        return null
      }
      const days = countDays(values.documentStartDate, values.documentEndDate)
      const endsAfterStart =
        toDateTime(values, POINTS.documentEnd) >
        toDateTime(values, POINTS.documentStart)
      const withinDays = days >= DOCUMENT_DAYS.min && days <= DOCUMENT_DAYS.max
      if (endsAfterStart && withinDays) return null
      return {
        message: SCHEDULE_MESSAGE.documentDays,
        fields: ROW_FIELDS.documentPeriod,
      }
    },
  )
}

function checkDocumentResult(
  values: ScheduleValues,
  limits: ScheduleLimits,
): ScheduleIssue | null {
  return firstIssue(
    () => checkPoint(values, POINTS.documentResult, limits),
    () => {
      if (
        !isCompletePoint(values, POINTS.documentResult) ||
        !isCompletePoint(values, POINTS.documentEnd)
      ) {
        return null
      }
      const afterDocumentEnd =
        toDateTime(values, POINTS.documentResult) >
        toDateTime(values, POINTS.documentEnd)
      if (afterDocumentEnd) return null
      return {
        message: SCHEDULE_MESSAGE.overlap,
        fields: ROW_FIELDS.documentResult,
      }
    },
  )
}

function checkInterviewPeriod(
  values: ScheduleValues,
  limits: ScheduleLimits,
): ScheduleIssue | null {
  return firstIssue(
    () => checkPoint(values, POINTS.interviewStart, limits),
    () => checkPoint(values, POINTS.interviewEnd, limits),
    () => {
      if (
        !isCompletePoint(values, POINTS.interviewStart) ||
        !isCompletePoint(values, POINTS.documentResult)
      ) {
        return null
      }
      if (values.interviewStartDate > values.documentResultDate) return null
      return {
        message: SCHEDULE_MESSAGE.overlap,
        fields: ["interviewStartDate"],
      }
    },
    () => {
      if (
        !isCompletePoint(values, POINTS.interviewStart) ||
        !isCompletePoint(values, POINTS.interviewEnd)
      ) {
        return null
      }
      const days = countDays(values.interviewStartDate, values.interviewEndDate)
      if (days >= INTERVIEW_DAYS.min && days <= INTERVIEW_DAYS.max) return null
      return {
        message: SCHEDULE_MESSAGE.interviewDays,
        fields: ROW_FIELDS.interviewPeriod,
      }
    },
  )
}

function checkInterviewResult(
  values: ScheduleValues,
  limits: ScheduleLimits,
): ScheduleIssue | null {
  return firstIssue(
    () => checkPoint(values, POINTS.interviewResult, limits),
    () => {
      if (
        !isCompletePoint(values, POINTS.interviewResult) ||
        !isCompletePoint(values, POINTS.interviewEnd)
      ) {
        return null
      }
      const daysAfter =
        toDayNumber(values.interviewResultDate) -
        toDayNumber(values.interviewEndDate)
      if (daysAfter >= 1 && daysAfter <= MAX_DAYS_AFTER_INTERVIEW) return null
      return {
        message: SCHEDULE_MESSAGE.interviewResult,
        fields: ["interviewResultDate"],
      }
    },
  )
}

const ROW_CHECKS: Record<
  ScheduleRow,
  (values: ScheduleValues, limits: ScheduleLimits) => ScheduleIssue | null
> = {
  documentPeriod: checkDocumentPeriod,
  documentResult: checkDocumentResult,
  interviewPeriod: checkInterviewPeriod,
  interviewResult: checkInterviewResult,
}

export function findScheduleIssues(
  values: ScheduleValues,
  limits: ScheduleLimits,
): ScheduleIssues {
  const issues: ScheduleIssues = {}
  for (const row of SCHEDULE_ROWS) {
    const issue = ROW_CHECKS[row](values, limits)
    if (issue) issues[row] = issue
  }
  return issues
}

export function findMissingFields(values: ScheduleValues): ScheduleField[] {
  return (Object.keys(values) as ScheduleField[]).filter((field) => {
    const value = values[field]
    return field.endsWith("Date") ? !isValidDate(value) : !isValidTime(value)
  })
}

export function exceedsTotalDays(values: ScheduleValues): boolean {
  if (
    !isValidDate(values.documentStartDate) ||
    !isValidDate(values.interviewResultDate)
  ) {
    return false
  }
  return (
    countDays(values.documentStartDate, values.interviewResultDate) >
    MAX_TOTAL_DAYS
  )
}

export function getDisabledDateReason(
  date: string,
  period: RecruitingPeriod | null,
  today: string,
): DisabledDateReason | null {
  if (period && (date < period.startDate || date > period.endDate)) {
    return "outside"
  }
  if (date < today) return "past"
  return null
}

export function getNextDateField(
  values: ScheduleValues,
  current: ScheduleDateField,
): ScheduleDateField {
  const index = SCHEDULE_DATE_FIELDS.indexOf(current)
  const next = SCHEDULE_DATE_FIELDS.slice(index + 1).find(
    (field) => values[field] === "",
  )
  return next ?? current
}

export function getFirstEmptyDateField(
  values: ScheduleValues,
): ScheduleDateField {
  return (
    SCHEDULE_DATE_FIELDS.find((field) => values[field] === "") ??
    "documentStartDate"
  )
}

function toLocalDate(date: string): Date {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number)
  return new Date(year, month - 1, day)
}

function rangeOf(startDate: string, endDate: string): CalendarRange | null {
  const start = isValidDate(startDate) ? toLocalDate(startDate) : null
  const end = isValidDate(endDate) ? toLocalDate(endDate) : null
  if (start && end) return { start, end }
  const single = start ?? end
  return single ? { start: single, end: single } : null
}

export function getCalendarRanges(values: ScheduleValues): CalendarRange[] {
  return [
    rangeOf(values.documentStartDate, values.documentEndDate),
    rangeOf(values.documentResultDate, ""),
    rangeOf(values.interviewStartDate, values.interviewEndDate),
    rangeOf(values.interviewResultDate, ""),
  ].filter((range) => range !== null)
}

function formatMonthDay(date: string): string {
  const [, month = 1, day = 1] = date.split("-").map(Number)
  return `${month}월 ${day}일`
}

function formatPoint(values: ScheduleValues, point: SchedulePoint): string {
  const { date, time } = readPoint(values, point)
  const monthDay = formatMonthDay(date)
  return point.timeField ? `${monthDay} ${time}` : monthDay
}

function isRowComplete(values: ScheduleValues, row: ScheduleRow): boolean {
  return ROW_FIELDS[row].every((field) =>
    field.endsWith("Date")
      ? isValidDate(values[field])
      : isValidTime(values[field]),
  )
}

export function getScheduleCards(values: ScheduleValues): ScheduleCard[] {
  const cards: ScheduleCard[] = [
    {
      row: "documentPeriod",
      title: "서류 모집",
      start: formatPoint(values, POINTS.documentStart),
      end: formatPoint(values, POINTS.documentEnd),
    },
    {
      row: "documentResult",
      title: "서류 결과 발표",
      start: formatPoint(values, POINTS.documentResult),
    },
    {
      row: "interviewPeriod",
      title: "면접 진행",
      start: formatPoint(values, POINTS.interviewStart),
      end: formatPoint(values, POINTS.interviewEnd),
    },
    {
      row: "interviewResult",
      title: "면접 결과 발표",
      start: formatPoint(values, POINTS.interviewResult),
    },
  ]
  return cards.filter((card) => isRowComplete(values, card.row))
}
