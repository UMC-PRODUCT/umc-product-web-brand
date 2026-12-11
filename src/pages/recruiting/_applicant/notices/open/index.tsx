import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { openNoticesQuery } from "@/api/notice.queries"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

import { NoticeEmpty } from "../-components/NoticeEmpty"
import { OpenNoticeView } from "../-components/OpenNoticeView"

const PAGE_DESCRIPTION = "진행 중인 모집 공고를 확인하고 지원할 수 있어요."
const EMPTY_MESSAGE = "진행 중인 모집 공고가 없어요."
const LOADING_MESSAGE = "모집 공고를 불러오고 있어요."
const LOAD_ERROR_MESSAGE = "모집 공고를 불러오지 못했어요."

export const Route = createFileRoute("/recruiting/_applicant/notices/open/")({
  component: OpenNoticesPage,
})

function OpenNoticesPage() {
  const {
    data: notices = [],
    isPending,
    isError,
  } = useQuery(openNoticesQuery())
  // 진행 중인 공고는 한 건만 노출한다고 가정한다
  const notice = notices[0]

  return (
    // Figma 1766:278521 Contents Area 여백 48 120 80 32, 본문 최대 폭 1072
    <div className="pt-(--umc-spacing-padding-48) pr-[120px] pb-[80px] pl-(--umc-spacing-padding-32)">
      <div className="flex max-w-[1072px] flex-col gap-(--umc-spacing-gap-32)">
        <RecruitingPageHeader
          description={PAGE_DESCRIPTION}
          title="진행 중인 공고"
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
        ) : notice ? (
          <OpenNoticeView notice={notice} />
        ) : (
          <NoticeEmpty message={EMPTY_MESSAGE} />
        )}
      </div>
    </div>
  )
}
