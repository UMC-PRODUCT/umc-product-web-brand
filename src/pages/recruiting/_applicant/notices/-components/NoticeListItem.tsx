import { Link, type LinkProps } from "@tanstack/react-router"
import { PartTag, Tag } from "@umc-product/react"

import { type NoticeStatus, type NoticeSummary } from "@/api/notice.types"
import { cn } from "@/utils/cn"

import { formatNoticePeriod } from "./noticeDate"

// Figma Brand/Recruiting/Tag: Open = Brand/Weak, Closed = Neutral/Weak
const STATUS_TAG = {
  open: { label: "모집 중", color: "brand" },
  closed: { label: "모집 마감", color: "neutral" },
} as const

// 제목의 버튼·링크를 카드 전체로 넓혀, 카드 어디를 눌러도 동작하고 이름은 제목으로 읽히게 한다
const CARD_ACTION_CLASS = cn(
  "text-left outline-none after:absolute after:inset-0 after:rounded-(--umc-radius-16)",
  "focus-visible:after:outline-2 focus-visible:after:outline-teal-500 focus-visible:after:outline-offset-2",
)

interface NoticeListItemProps {
  notice: NoticeSummary
  status: NoticeStatus
  // 상태 태그의 문구를 바꿀 때만 넘긴다 (예: 내 지원서의 "모집 마감 D-10")
  tagLabel?: string
  // 비로그인 목록은 로그인 모달을 연다. 없으면 link로 이동한다
  onSelect?: () => void
  // 기본은 마감 공고 상세다
  link?: Pick<LinkProps, "to" | "params">
}

// Figma 1766:291404 Brand/Recruiting/List Item (Default, Hover, image)
export function NoticeListItem({
  notice,
  status,
  tagLabel,
  onSelect,
  link = {
    to: "/recruiting/notices/closed/$noticeId",
    params: { noticeId: notice.noticeId },
  },
}: NoticeListItemProps) {
  const tag = STATUS_TAG[status]

  return (
    <article
      className={cn(
        "group relative rounded-(--umc-radius-16) bg-fill-neutral-default",
        // Figma 1766:279148 테두리 Color/Neutrals/TealGray-100(#f6f7f7)은 코드 토큰 teal-grey-100(#eff0f0)과 값이 달라 코드 토큰을 따른다
        "border border-teal-grey-100",
        // Figma 2599:146817 Hover: 테두리 Border/Brand/Medium-300(#7ac7c1)
        "hover:border-primary-medium-300",
        // Figma 1766:279148 여백 20 24에서 안쪽 테두리 1px을 뺐다
        "px-[23px] py-[19px]",
        // Figma 1766:279148 그림자 0 4px 16px #eff0f0 50%는 shadow-drop-neutral-3(30%)과 투명도가 달라 임의 값을 쓴다
        "shadow-[0_4px_16px_0_#eff0f080]",
      )}
    >
      {/* Figma 1766:279150 행 위쪽 여백 2px(pad 2,0,0,0)으로 카드 높이 116px을 맞춘다. --umc-spacing-padding-2 토큰이 없어 --umc-spacing-2를 쓴다 */}
      <div className="flex items-start justify-between gap-(--umc-spacing-gap-16) pt-(--umc-spacing-2)">
        <div className="flex min-w-0 items-start gap-(--umc-spacing-gap-16)">
          {notice.schoolLogoImageUrl ? (
            <img
              alt=""
              className="size-[60px] shrink-0 rounded-(--umc-radius-full) border border-neutral-weaker-100 object-cover"
              src={notice.schoolLogoImageUrl}
            />
          ) : (
            <div
              aria-hidden="true"
              className="size-[60px] shrink-0 rounded-(--umc-radius-full) border border-neutral-weaker-100 bg-fill-neutral-strong-200"
            />
          )}

          <div className="flex min-w-0 flex-col gap-(--umc-spacing-gap-8)">
            <div className="flex flex-col gap-[2px]">
              {/* Figma 2599:146817 Hover: 제목 Text/Brand/Strong-800 */}
              <h2 className="text-label-3-semibold text-neutral-strong-800 group-hover:text-brand-strong-800">
                {onSelect ? (
                  <button
                    aria-haspopup="dialog"
                    className={CARD_ACTION_CLASS}
                    onClick={onSelect}
                    type="button"
                  >
                    {notice.title}
                  </button>
                ) : (
                  <Link {...link} className={CARD_ACTION_CLASS}>
                    {notice.title}
                  </Link>
                )}
              </h2>
              {/* Figma 1766:279148 모집 기간 13px/150% regular는 대응하는 body-4-regular 유틸이 없어 임의 값을 쓴다 */}
              <p className="font-normal text-[13px] text-placeholder leading-[1.5]">
                {formatNoticePeriod(
                  notice.documentStartAt,
                  notice.documentEndAt,
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-(--umc-spacing-gap-6)">
              {notice.parts.map((part) => (
                <PartTag key={part} part={part} size="sm" variant="filled" />
              ))}
            </div>
          </div>
        </div>

        {/* Figma 2210:339639 태그 폭 58 */}
        <Tag
          className="min-w-[58px] shrink-0 justify-center"
          color={tag.color}
          size="sm"
          variant="weak"
        >
          {tagLabel ?? tag.label}
        </Tag>
      </div>
    </article>
  )
}
