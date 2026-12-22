import { useState } from "react"

import { formatDate } from "@/components/recruiting/date-field/dateValue"

import {
  EMPTY_SCHEDULE,
  exceedsTotalDays,
  findMissingFields,
  findScheduleIssues,
  getFirstEmptyDateField,
  getNextDateField,
  type RecruitingPeriod,
  SCHEDULE_DATE_FIELDS,
  SCHEDULE_MESSAGE,
  type ScheduleDateField,
  type ScheduleField,
  type ScheduleIssues,
  type ScheduleValues,
} from "./recruitingSchedule"

const DATE_TEXT_LENGTH = 10
const TIME_TEXT_LENGTH = 5

export type CompleteResult = { ok: true } | { ok: false; message?: string }

function isDateField(field: ScheduleField): field is ScheduleDateField {
  return (SCHEDULE_DATE_FIELDS as readonly ScheduleField[]).includes(field)
}

function isFilledText(field: ScheduleField, value: string): boolean {
  const length = isDateField(field) ? DATE_TEXT_LENGTH : TIME_TEXT_LENGTH
  return value.length === length
}

function without<T>(set: ReadonlySet<T>, item: T): ReadonlySet<T> {
  if (!set.has(item)) return set
  const next = new Set(set)
  next.delete(item)
  return next
}

function withItem<T>(set: ReadonlySet<T>, item: T): ReadonlySet<T> {
  if (set.has(item)) return set
  return new Set(set).add(item)
}

function readToday(): string {
  return formatDate(new Date())
}

const NO_FIELDS: ReadonlySet<ScheduleField> = new Set()

export function useScheduleForm(period: RecruitingPeriod | null) {
  const [values, setValues] = useState<ScheduleValues>(EMPTY_SCHEDULE)
  const [editingFields, setEditingFields] = useState(NO_FIELDS)
  const [missingFields, setMissingFields] = useState(NO_FIELDS)
  const [activeDateField, setActiveDateField] =
    useState<ScheduleDateField | null>(null)

  const [today, setToday] = useState(readToday)
  const issues = findScheduleIssues(values, { period, today })
  const visibleIssues: ScheduleIssues = Object.fromEntries(
    Object.entries(issues).filter(([, issue]) =>
      issue.fields.every((field) => !editingFields.has(field)),
    ),
  )
  const invalidFields = new Set<ScheduleField>(missingFields)
  for (const issue of Object.values(visibleIssues)) {
    for (const field of issue.fields) invalidFields.add(field)
  }

  const setField = (field: ScheduleField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }))
    setToday(readToday())
    setMissingFields((current) => without(current, field))
    setEditingFields((current) =>
      isFilledText(field, value)
        ? without(current, field)
        : withItem(current, field),
    )
  }

  const focusField = (field: ScheduleField) => {
    if (isDateField(field)) setActiveDateField(field)
  }

  const blurField = (field: ScheduleField) => {
    setEditingFields((current) => without(current, field))
  }

  const pickDate = (date: Date) => {
    const target = activeDateField ?? getFirstEmptyDateField(values)
    const nextValues = { ...values, [target]: formatDate(date) }
    setField(target, nextValues[target])
    setActiveDateField(getNextDateField(nextValues, target))
  }

  const complete = (): CompleteResult => {
    setEditingFields(NO_FIELDS)
    const missing = findMissingFields(values)
    if (missing.length > 0) {
      setMissingFields(new Set(missing))
      return { ok: false, message: SCHEDULE_MESSAGE.missing }
    }
    const currentToday = readToday()
    setToday(currentToday)
    const currentIssues = findScheduleIssues(values, {
      period,
      today: currentToday,
    })
    if (Object.keys(currentIssues).length > 0) return { ok: false }
    if (exceedsTotalDays(values)) {
      return { ok: false, message: SCHEDULE_MESSAGE.totalDays }
    }
    return { ok: true }
  }

  return {
    values,
    visibleIssues,
    isInvalid: (field: ScheduleField) => invalidFields.has(field),
    setField,
    focusField,
    blurField,
    pickDate,
    complete,
  }
}

export type ScheduleForm = ReturnType<typeof useScheduleForm>
