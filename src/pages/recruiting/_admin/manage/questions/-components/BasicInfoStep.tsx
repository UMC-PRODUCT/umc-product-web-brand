import { WarningIcon } from "@umc-product/icons"
import {
  Button,
  SectionHeader,
  TextInfoButton,
  Tooltip,
  useToast,
} from "@umc-product/react"
import { type ReactNode, useId, useState } from "react"

import { formatDate } from "@/components/recruiting/date-field/dateValue"

import {
  getCalendarRanges,
  getDisabledDateReason,
  getScheduleCards,
  type RecruitingPeriod,
  SCHEDULE_MESSAGE,
  type ScheduleRow,
} from "./recruitingSchedule"
import { ScheduleCalendar } from "./ScheduleCalendar"
import { DateTimeBox, type ScheduleInputHandlers } from "./ScheduleInputs"
import { type ScheduleForm } from "./useScheduleForm"

const DISABLED_DATE_TOAST = {
  outside: SCHEDULE_MESSAGE.outsideDateToast,
  past: SCHEDULE_MESSAGE.pastDateToast,
} as const

const NO_PERIOD_DESCRIPTION =
  "공식 리크루팅 기간이 아직 정해지지 않았어요. 기수 설정에서 기간을 먼저 정해 주세요."

function formatPeriodPoint(date: string, time: string): string {
  const [year, month, day] = date.split("-")
  return `${year}년 ${month}월 ${day}일 (${time})`
}

function toMonth(date: string): Date {
  const [year = 0, month = 1] = date.split("-").map(Number)
  return new Date(year, month - 1, 1)
}

interface BasicInfoStepProps {
  period: RecruitingPeriod | null
  form: ScheduleForm
  onNext: () => void
}

export function BasicInfoStep({ period, form, onNext }: BasicInfoStepProps) {
  const toast = useToast()
  const headingId = useId()
  const [month, setMonth] = useState(() =>
    period ? toMonth(period.startDate) : new Date(),
  )
  const today = formatDate(new Date())

  const showErrorToast = (message: string) => {
    toast.show({
      message,
      color: "error",
      icon: <WarningIcon weight="fill" />,
    })
  }

  const handlers: ScheduleInputHandlers = {
    isInvalid: form.isInvalid,
    onValueChange: form.setField,
    onFocus: form.focusField,
    onBlur: form.blurField,
  }

  const handleDisabledPick = (date: Date) => {
    const reason = getDisabledDateReason(formatDate(date), period, today)
    if (reason) showErrorToast(DISABLED_DATE_TOAST[reason])
  }

  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-16)">
      <section
        aria-labelledby={headingId}
        className="flex flex-col gap-(--umc-spacing-gap-32) rounded-(--umc-radius-14) border border-neutral-weaker-100 bg-white pt-[33px] pr-[9px] pb-[43px] pl-[27px]"
      >
        <SectionHeader
          description={<PeriodDescription period={period} />}
          id={headingId}
          number="01"
          size="lg"
          title="기간 설정"
        />
        <div className="flex gap-(--umc-spacing-gap-28) pl-10">
          <ScheduleCalendar
            cards={getScheduleCards(form.values)}
            isDateDisabled={(date) =>
              getDisabledDateReason(formatDate(date), period, today) !== null
            }
            month={month}
            onDisabledPick={handleDisabledPick}
            onMonthChange={setMonth}
            onPick={form.pickDate}
            ranges={getCalendarRanges(form.values)}
          />
          <ScheduleFields form={form} handlers={handlers} />
        </div>
      </section>
      <div className="flex justify-end pr-4">
        <Button onClick={onNext} size="md">
          다음
        </Button>
      </div>
    </div>
  )
}

function PeriodDescription({ period }: { period: RecruitingPeriod | null }) {
  if (!period) return NO_PERIOD_DESCRIPTION
  return (
    <>
      공식 리크루팅 기간은{" "}
      <span className="text-brand-default-600">
        {formatPeriodPoint(period.startDate, period.startTime)} -{" "}
        {formatPeriodPoint(period.endDate, period.endTime)}
      </span>{" "}
      이에요.
      <br />
      해당 기간 내에서 모집 일정을 설정해 주세요.
    </>
  )
}

interface ScheduleFieldsProps {
  form: ScheduleForm
  handlers: ScheduleInputHandlers
}

function ScheduleFields({ form, handlers }: ScheduleFieldsProps) {
  const { values, visibleIssues } = form
  const errorId = useId()
  const describedBy = (row: ScheduleRow) =>
    visibleIssues[row] ? `${errorId}-${row}` : undefined
  const rowError = (row: ScheduleRow) =>
    visibleIssues[row] && (
      <p
        className="pl-[72px] text-caption-2-regular text-error"
        id={`${errorId}-${row}`}
      >
        {visibleIssues[row].message}
      </p>
    )

  return (
    <div className="flex w-[620px] flex-col gap-[6px] pt-2">
      <div className="flex flex-col gap-(--umc-spacing-gap-40)">
        <ScheduleGroup number="01" title="서류">
          <ScheduleRowLayout
            error={rowError("documentPeriod")}
            label="모집 기간"
          >
            <DateTimeBox
              dateField="documentStartDate"
              dateValue={values.documentStartDate}
              describedBy={describedBy("documentPeriod")}
              handlers={handlers}
              label="서류 모집 시작"
              leading="시작"
              timeField="documentStartTime"
              timeValue={values.documentStartTime}
            />
            <PeriodTilde />
            <DateTimeBox
              dateField="documentEndDate"
              dateValue={values.documentEndDate}
              describedBy={describedBy("documentPeriod")}
              handlers={handlers}
              label="서류 모집 종료"
              leading="종료"
              timeField="documentEndTime"
              timeValue={values.documentEndTime}
            />
          </ScheduleRowLayout>
          <ScheduleRowLayout
            error={rowError("documentResult")}
            label="결과 발표"
          >
            <DateTimeBox
              dateField="documentResultDate"
              dateValue={values.documentResultDate}
              describedBy={describedBy("documentResult")}
              handlers={handlers}
              label="서류 결과 발표"
              leading="시작"
              timeField="documentResultTime"
              timeValue={values.documentResultTime}
            />
          </ScheduleRowLayout>
        </ScheduleGroup>
        <ScheduleGroup number="02" title="면접">
          <ScheduleRowLayout error={rowError("interviewPeriod")} label="기간">
            <DateTimeBox
              dateField="interviewStartDate"
              dateValue={values.interviewStartDate}
              describedBy={describedBy("interviewPeriod")}
              handlers={handlers}
              label="면접 시작"
              leading="시작"
            />
            <PeriodTilde />
            <DateTimeBox
              dateField="interviewEndDate"
              dateValue={values.interviewEndDate}
              describedBy={describedBy("interviewPeriod")}
              handlers={handlers}
              label="면접 종료"
              leading="종료"
            />
          </ScheduleRowLayout>
          <ScheduleRowLayout
            error={rowError("interviewResult")}
            label="결과 발표"
          >
            <DateTimeBox
              dateField="interviewResultDate"
              dateValue={values.interviewResultDate}
              describedBy={describedBy("interviewResult")}
              handlers={handlers}
              label="면접 결과 발표"
              leading="시작"
              timeField="interviewResultTime"
              timeValue={values.interviewResultTime}
            />
          </ScheduleRowLayout>
        </ScheduleGroup>
      </div>
      <SchedulePolicyInfo />
    </div>
  )
}

interface ScheduleGroupProps {
  number: string
  title: string
  children: ReactNode
}

function ScheduleGroup({ number, title, children }: ScheduleGroupProps) {
  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-16)">
      <SectionHeader level={3} number={number} size="md" title={title} />
      <div className="flex flex-col gap-(--umc-spacing-gap-20) pl-(--umc-spacing-padding-12)">
        {children}
      </div>
    </div>
  )
}

interface ScheduleRowLayoutProps {
  label: string
  error: ReactNode
  children: ReactNode
}

function ScheduleRowLayout({ label, error, children }: ScheduleRowLayoutProps) {
  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-4)">
      <div className="flex items-center">
        <span className="w-[72px] shrink-0 text-body-1-medium text-neutral-medium-600">
          {label}
        </span>
        <div className="flex items-center gap-(--umc-spacing-gap-8)">
          {children}
        </div>
      </div>
      {error}
    </div>
  )
}

function PeriodTilde() {
  return (
    <span aria-hidden className="text-disabled text-label-5-medium">
      ~
    </span>
  )
}

function SchedulePolicyInfo() {
  return (
    <div className="pl-[84px]">
      <Tooltip
        content={
          <>
            <span className="text-brand-default-600">서류 접수 기간</span>은
            정규 모집 3-17일, 추가 모집은 1-8일로 설정할 수 있어요.
            <br />
            <span className="text-brand-default-600">면접 기간</span>은 최대
            6일, 결과 발표는 면접 종료 후 6일 이내로 설정할 수 있어요.
          </>
        }
        mode="light"
        side="bottom"
        size="sm"
      >
        <TextInfoButton>모집 기간 설정</TextInfoButton>
      </Tooltip>
    </div>
  )
}
