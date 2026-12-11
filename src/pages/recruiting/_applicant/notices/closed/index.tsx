import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { closedNoticesQuery } from "@/api/notice.queries"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

import { NoticeDetailCard } from "../-components/NoticeDetailCard"
import { NoticeEmpty } from "../-components/NoticeEmpty"
import { NoticeListItem } from "../-components/NoticeListItem"

const PAGE_DESCRIPTION = "마감된 공고를 확인할 수 있어요."
const EMPTY_MESSAGE = "마감된 모집 공고가 없어요."
const LOADING_MESSAGE = "마감된 공고를 불러오고 있어요."
const LOAD_ERROR_MESSAGE = "마감된 공고를 불러오지 못했어요."

export const Route = createFileRoute("/recruiting/_applicant/notices/closed/")({
  component: ClosedNoticesPage,
})

function ClosedNoticesPage() {
  const {
    data: notices = [],
    isPending,
    isError,
  } = useQuery(closedNoticesQuery())
  const singleNotice = notices.length === 1 ? notices[0] : undefined

  return (
    // Figma 1766:278521 Contents Area 여백 48 120 80 32, 본문 최대 폭 1072
    <div className="pt-(--umc-spacing-padding-48) pr-[120px] pb-[80px] pl-(--umc-spacing-padding-32)">
      <div className="flex max-w-[1072px] flex-col gap-(--umc-spacing-gap-32)">
        <RecruitingPageHeader
          description={PAGE_DESCRIPTION}
          title="마감된 공고"
        />

        {isPending ? (
          <p
            className="py-16 text-center text-body-1-medium text-neutral-weak-500"
            role="status"
          >
            {LOADING_MESSAGE}
          </p>
        ) : isError ? (
          <p
            className="py-16 text-center text-body-1-medium text-neutral-weak-500"
            role="alert"
          >
            {LOAD_ERROR_MESSAGE}
          </p>
        ) : notices.length === 0 ? (
          <NoticeEmpty message={EMPTY_MESSAGE} />
        ) : singleNotice ? (
          <NoticeDetailCard notice={singleNotice} />
        ) : (
          <ul className="flex flex-col gap-(--umc-spacing-gap-12)">
            {notices.map((notice) => (
              <li key={notice.noticeId}>
                <NoticeListItem notice={notice} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
