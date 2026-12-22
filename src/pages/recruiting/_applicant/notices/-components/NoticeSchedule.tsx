import { type NoticeDetail } from "@/api/notice.types"
import { cn } from "@/utils/cn"

import { formatScheduleDateTime } from "./noticeDate"

interface NoticeScheduleProps {
  notice: NoticeDetail
}

// Figma 2188:311333 모집 일정 박스: 바깥 좌우 여백 12, 바탕 Fill/Neutral/Weak-75(#f7f8f8), 모서리 20, 안쪽 여백 24/32
export function NoticeSchedule({ notice }: NoticeScheduleProps) {
  return (
    <div className="px-(--umc-spacing-padding-12)">
      <div className="rounded-(--umc-radius-20) bg-fill-neutral-weak-75 px-(--umc-spacing-padding-32) py-(--umc-spacing-padding-24)">
        <NoticeScheduleList notice={notice} />
      </div>
    </div>
  )
}

interface NoticeScheduleListProps {
  notice: NoticeDetail
  labelClassName?: string
}

// 바탕 없이 일정 줄만 그린다. 제출 확인 모달처럼 이미 카드 안에 있을 때 쓴다
export function NoticeScheduleList({
  notice,
  labelClassName,
}: NoticeScheduleListProps) {
  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-24)">
      <dl className="flex flex-col gap-(--umc-spacing-gap-16)">
        <ScheduleRangeRow
          end={formatScheduleDateTime(notice.documentEndAt)}
          label="서류 모집 기간"
          labelClassName={labelClassName}
          start={formatScheduleDateTime(notice.documentStartAt)}
        />
        <ScheduleSingleRow
          label="서류 결과 발표"
          labelClassName={labelClassName}
          value={formatScheduleDateTime(notice.documentResultPublishedAt)}
        />
      </dl>
      <dl className="flex flex-col gap-(--umc-spacing-gap-16)">
        {notice.interviewStartAt && notice.interviewEndAt && (
          <ScheduleRangeRow
            end={formatScheduleDateTime(notice.interviewEndAt)}
            label="면접 진행 기간"
            labelClassName={labelClassName}
            start={formatScheduleDateTime(notice.interviewStartAt)}
          />
        )}
        <ScheduleSingleRow
          label={notice.interviewStartAt ? "면접 결과 발표" : "최종 결과 발표"}
          labelClassName={labelClassName}
          value={formatScheduleDateTime(notice.finalResultPublishedAt)}
        />
      </dl>
    </div>
  )
}

interface ScheduleRangeRowProps {
  label: string
  labelClassName?: string
  start: { date: string; time: string }
  end: { date: string; time: string }
}

function ScheduleRangeRow({
  label,
  labelClassName,
  start,
  end,
}: ScheduleRangeRowProps) {
  return (
    <div className="flex items-center gap-(--umc-spacing-gap-28)">
      <dt
        className={cn(
          "w-[80px] shrink-0 text-body-3-medium text-neutral-weak-500",
          labelClassName,
        )}
      >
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
  labelClassName?: string
  value: { date: string; time: string }
}

function ScheduleSingleRow({
  label,
  labelClassName,
  value,
}: ScheduleSingleRowProps) {
  return (
    <div className="flex items-center gap-(--umc-spacing-gap-28)">
      <dt
        className={cn(
          "w-[80px] shrink-0 text-body-3-medium text-neutral-weak-500",
          labelClassName,
        )}
      >
        {label}
      </dt>
      <dd className="flex items-center gap-(--umc-spacing-gap-4) text-label-3-medium text-neutral-medium-600">
        <span>{value.date}</span>
        <span>{value.time}</span>
      </dd>
    </div>
  )
}
