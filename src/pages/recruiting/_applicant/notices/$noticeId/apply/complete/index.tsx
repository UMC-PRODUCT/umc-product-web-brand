import { useQuery } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import {
  type BreadcrumbItem,
  Button,
  PartTag,
  SectionHeader,
} from "@umc-product/react"

import { type ChallengerTrack } from "@/api/applicationForm.types"
import { noticeDetailQuery } from "@/api/notice.queries"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"

import { requireApplicantLogin } from "../../../../-components/requireApplicantLogin"
import {
  getPartTagPart,
  getTrackLabel,
  isChallengerTrack,
} from "../../../-components/apply/trackLabels"
import { NoticeSchedule } from "../../../-components/NoticeSchedule"

const PAGE_TITLE = "지원서 제출 완료"
const PAGE_DESCRIPTION = "지원서 제출 내역과 이후 모집 일정을 확인할 수 있어요."
const LOADING_MESSAGE = "제출 내역을 불러오고 있어요."
const LOAD_ERROR_MESSAGE = "제출 내역을 불러오지 못했어요."
const NOTICE_GUIDE_LINES = [
  "이후 모집 일정과 결과는 회원정보에 등록된 이메일로 안내해 드려요.",
  "아래 모집 일정을 확인해 주세요.",
]

// Figma 2586:148210 브레드크럼
const COMPLETE_BREADCRUMBS: BreadcrumbItem[] = [
  { label: "모집 공고" },
  { label: "진행 중인 공고", href: "/recruiting/notices/open" },
  { label: "지원하기" },
  { label: PAGE_TITLE },
]

interface CompleteSearch {
  part?: ChallengerTrack
}

export const Route = createFileRoute(
  "/recruiting/_applicant/notices/$noticeId/apply/complete/",
)({
  beforeLoad: requireApplicantLogin,
  // 라우터가 검증 결과를 원래 검색값 위에 덮어쓰므로 잘못된 값은 undefined로 덮는다
  validateSearch: (search: Record<string, unknown>): CompleteSearch => ({
    part: isChallengerTrack(search.part) ? search.part : undefined,
  }),
  component: ApplyCompletePage,
})

function ApplyCompletePage() {
  const { noticeId } = Route.useParams()
  const { part } = Route.useSearch()
  const navigate = useNavigate()
  const {
    data: notice,
    isPending,
    isError,
  } = useQuery(noticeDetailQuery(noticeId))
  const partTag = part ? getPartTagPart(part) : undefined

  return (
    // Figma 1766:278521 Contents Area 여백 48 120 80 32, 본문 최대 폭 1072
    <div className="pt-(--umc-spacing-padding-48) pr-[120px] pb-[80px] pl-(--umc-spacing-padding-32)">
      <div className="flex max-w-[1072px] flex-col gap-(--umc-spacing-gap-32)">
        <RecruitingPageHeader
          breadcrumbs={COMPLETE_BREADCRUMBS}
          description={PAGE_DESCRIPTION}
          title={PAGE_TITLE}
        />

        {isPending ? (
          <p
            className="py-16 text-center text-body-1-medium text-neutral-weak-500"
            role="status"
          >
            {LOADING_MESSAGE}
          </p>
        ) : isError || !notice ? (
          <p
            className="py-16 text-center text-body-1-medium text-neutral-weak-500"
            role="alert"
          >
            {LOAD_ERROR_MESSAGE}
          </p>
        ) : (
          <div className="flex flex-col gap-(--umc-spacing-gap-16)">
            <article className="flex flex-col gap-(--umc-spacing-gap-32) rounded-(--umc-radius-14) border border-neutral-weaker-100 bg-fill-neutral-default pt-[33px] pr-[31px] pb-[41px] pl-[31px]">
              <header className="flex flex-wrap items-center gap-(--umc-spacing-gap-8)">
                {/* Figma 2586:148221 인스턴스 값: 제목 22px, 색 Brand/Strong-800, 투명도 80% (공고 상세 카드와 같다) */}
                <SectionHeader
                  level={2}
                  size="lg"
                  title={
                    <span className="text-brand-strong-800 text-title-1-semibold opacity-80">
                      {notice.title}
                    </span>
                  }
                />
                {part && partTag ? (
                  <PartTag part={partTag} size="sm" variant="filled" />
                ) : null}
              </header>

              <div className="flex flex-col gap-(--umc-spacing-gap-32)">
                <div className="flex flex-col gap-(--umc-spacing-gap-24) px-(--umc-spacing-padding-12) text-body-1-regular text-neutral-medium-600">
                  {part ? (
                    <p>
                      {getTrackLabel(part)} 파트 지원서가 정상적으로
                      제출되었어요.
                    </p>
                  ) : (
                    <p>지원서가 정상적으로 제출되었어요.</p>
                  )}
                  <p>
                    {NOTICE_GUIDE_LINES.map((line) => (
                      <span className="block" key={line}>
                        {line}
                      </span>
                    ))}
                  </p>
                </div>
                <NoticeSchedule notice={notice} />
              </div>
            </article>

            {/* Figma 2586:148210 버튼: 이전은 왼쪽, 내 지원서 보기는 오른쪽 */}
            <div className="flex items-center justify-between px-(--umc-spacing-padding-12)">
              <Button
                color="neutral"
                onClick={() =>
                  void navigate({ to: "/recruiting/notices/open" })
                }
                size="md"
                variant="weak"
              >
                이전
              </Button>
              <Button
                className="w-[200px]"
                color="brand"
                onClick={() =>
                  void navigate({ to: "/recruiting/applications" })
                }
                size="md"
                variant="fill"
              >
                내 지원서 보기
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
