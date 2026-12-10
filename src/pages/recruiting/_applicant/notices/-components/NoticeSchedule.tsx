import { type NoticeSchedule as NoticeScheduleData } from "@/api/notice.types"

import { formatScheduleDateTime } from "./noticeDate"

interface NoticeScheduleProps {
  schedule: NoticeScheduleData
}

// Figma 2188:311333 모집 일정 박스: 바깥 좌우 여백 12, 바탕 Fill/Neutral/Weak-75(#f7f8f8), 모서리 20, 안쪽 여백 24/32
export function NoticeSchedule({ schedule }: NoticeScheduleProps) {
  const documentStart = formatScheduleDateTime(schedule.documentStart)
  const documentEnd = formatScheduleDateTime(schedule.documentEnd)
  const documentResult = formatScheduleDateTime(schedule.documentResult)
  const interviewStart = formatScheduleDateTime(schedule.interviewStart)
  const interviewEnd = formatScheduleDateTime(schedule.interviewEnd)
  const interviewResult = formatScheduleDateTime(schedule.interviewResult)

  return (
    <div className="px-(--umc-spacing-padding-12)">
      <dl className="flex flex-col gap-(--umc-spacing-gap-24) rounded-(--umc-radius-20) bg-fill-neutral-weak-75 px-(--umc-spacing-padding-32) py-(--umc-spacing-padding-24)">
        <div className="flex flex-col gap-(--umc-spacing-gap-16)">
          <ScheduleRangeRow
            end={documentEnd}
            label="서류 모집 기간"
            start={documentStart}
          />
          <ScheduleSingleRow label="서류 결과 발표" value={documentResult} />
        </div>
        <div className="flex flex-col gap-(--umc-spacing-gap-16)">
          <ScheduleRangeRow
            end={interviewEnd}
            label="면접 진행 기간"
            start={interviewStart}
          />
          <ScheduleSingleRow label="면접 결과 발표" value={interviewResult} />
        </div>
      </dl>
    </div>
  )
}

interface ScheduleRangeRowProps {
  label: string
  start: { date: string; time: string }
  end: { date: string; time: string }
}

function ScheduleRangeRow({ label, start, end }: ScheduleRangeRowProps) {
  return (
    <div className="flex items-center gap-(--umc-spacing-gap-28)">
      <dt className="w-[80px] shrink-0 text-body-3-medium text-neutral-weak-500">
        {label}
      </dt>
      <dd className="flex flex-wrap items-center gap-(--umc-spacing-gap-6) text-label-3-medium text-neutral-medium-600">
        <span className="inline-flex items-center gap-(--umc-spacing-gap-4)">
          <span>{start.date}</span>
          <span>{start.time}</span>
        </span>
        <span className="text-label-5-medium text-placeholder">~</span>
        <span className="inline-flex items-center gap-(--umc-spacing-gap-4)">
          <span>{end.date}</span>
          <span>{end.time}</span>
        </span>
      </dd>
    </div>
  )
}

interface ScheduleSingleRowProps {
  label: string
  value: { date: string; time: string }
}

function ScheduleSingleRow({ label, value }: ScheduleSingleRowProps) {
  return (
    <div className="flex items-center gap-(--umc-spacing-gap-28)">
      <dt className="w-[80px] shrink-0 text-body-3-medium text-neutral-weak-500">
        {label}
      </dt>
      <dd className="flex items-center gap-(--umc-spacing-gap-4) text-label-3-medium text-neutral-medium-600">
        <span>{value.date}</span>
        <span>{value.time}</span>
      </dd>
    </div>
  )
}
