import { Panel, PanelCloseButton } from "@umc-product/react"
import { type ReactNode } from "react"

import { type InterviewGuide } from "@/api/myApplication.types"

import { formatInterviewDateTime } from "./applicationDate"

const LINK_FOCUS_CLASS =
  "rounded-(--umc-radius-6) outline-none focus-visible:outline-2 focus-visible:outline-teal-500 focus-visible:outline-offset-2"

interface InterviewGuidePanelProps {
  interview: InterviewGuide
  open: boolean
  onOpenChange: (open: boolean) => void
}

// Figma 2586:146925 Web/Panel: 폭 800
export function InterviewGuidePanel({
  interview,
  open,
  onOpenChange,
}: InterviewGuidePanelProps) {
  const { date, time } = formatInterviewDateTime(
    interview.startAt,
    interview.endAt,
  )

  return (
    <Panel
      className="[--umc-panel-width:800px]"
      headSlot={<PanelCloseButton />}
      onOpenChange={onOpenChange}
      open={open}
      title="면접 일정 안내"
    >
      {/* 랜딩 인스턴스 값(Figma 2586:144992): Contents Slot 여백 28 20 32 20, 간격 20 */}
      <div className="flex flex-col gap-(--umc-spacing-gap-20) px-(--umc-spacing-padding-20) pt-(--umc-spacing-padding-28) pb-(--umc-spacing-padding-32)">
        <p className="text-neutral-strong-800 text-title-2-medium">
          서류 전형 합격을 진심으로 축하드려요!
          <br />
          아래 면접 일정을 확인하고 정해진 시간에 참여해 주세요.
        </p>

        <div className="flex flex-col gap-(--umc-spacing-gap-8)">
          {/* Figma 2087332895: 여백 16 20 20 20 */}
          <dl className="flex flex-col gap-(--umc-spacing-gap-16) rounded-(--umc-radius-16) bg-fill-neutral-weaker-50 px-(--umc-spacing-padding-20) pt-(--umc-spacing-padding-16) pb-(--umc-spacing-padding-20)">
            <GuideRow label="면접 일시">
              <div className="flex items-center gap-(--umc-spacing-gap-8)">
                <span>{date}</span>
                <span>{time}</span>
              </div>
            </GuideRow>
            <GuideRow label="면접 참여 방법">
              <div className="flex items-center gap-(--umc-spacing-gap-8)">
                <span className="shrink-0 text-body-3-medium text-neutral-medium-600">
                  구글 미트 링크
                </span>
                <a
                  className={`min-w-0 break-all underline ${LINK_FOCUS_CLASS}`}
                  href={interview.meetingUrl}
                  rel="noreferrer"
                  target="_blank"
                >
                  {interview.meetingUrl}
                </a>
              </div>
              {interview.meetingDescription && (
                <p className="whitespace-pre-line text-body-3-medium text-neutral-medium-600">
                  {interview.meetingDescription}
                </p>
              )}
            </GuideRow>
          </dl>

          {interview.contact && (
            <div className="flex flex-col gap-(--umc-spacing-gap-4)">
              <p className="pl-(--umc-spacing-padding-4) text-body-3-medium text-neutral-weak-500">
                면접과 관련해 궁금한 점이 있다면, 아래 연락 수단을 통해 문의해
                주세요.
              </p>
              <p className="rounded-(--umc-radius-12) bg-fill-neutral-weak-75 px-(--umc-spacing-padding-16) py-(--umc-spacing-padding-12) text-body-2-regular text-neutral-medium-600">
                <a
                  className={`underline ${LINK_FOCUS_CLASS}`}
                  href={interview.contact.url}
                  rel="noreferrer"
                  target="_blank"
                >
                  {interview.contact.name}
                </a>
              </p>
            </div>
          )}
        </div>
      </div>
    </Panel>
  )
}

interface GuideRowProps {
  label: string
  children: ReactNode
}

function GuideRow({ label, children }: GuideRowProps) {
  return (
    <div className="flex flex-col gap-(--umc-spacing-gap-4)">
      <dt className="text-body-1-semibold text-brand-default-600">{label}</dt>
      {/* Figma 2087332892: 여백 12 16에서 안쪽 테두리 1px을 뺐다. 한 줄이면 높이 48 */}
      <dd className="flex min-h-[48px] flex-col justify-center gap-(--umc-spacing-gap-6) rounded-(--umc-radius-12) border border-neutral-weaker-100 bg-fill-neutral-weak-75 px-[15px] py-[11px] text-neutral-strong-800 text-title-4-medium">
        {children}
      </dd>
    </div>
  )
}
