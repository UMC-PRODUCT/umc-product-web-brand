import { PartTag, Tag } from "@umc-product/react"

import { type RecruitmentNotice } from "@/api/notice.types"
import { cn } from "@/utils/cn"

import { formatNoticePeriod } from "./noticeDate"

interface NoticeListItemProps {
  notice: RecruitmentNotice
}

// Figma 1766:279148 마감 공고 목록 카드 (2건 이상일 때 사용).
// 마감 공고 목록에서 상세로 이동하는 화면이 아직 미정이라 링크로 감싸지 않고,
// Figma Hover 상태(border-primary-medium-300)도 링크가 연결될 때 함께 적용한다
export function NoticeListItem({ notice }: NoticeListItemProps) {
  return (
    <article
      className={cn(
        "rounded-(--umc-radius-16) bg-fill-neutral-default",
        // Figma 1766:279148 테두리 Color/Neutrals/TealGray-100(#f6f7f7)은 코드 토큰 teal-grey-100(#eff0f0)과 값이 달라 코드 토큰을 따른다
        "border border-teal-grey-100",
        // Figma 1766:279148 여백 20 24에서 안쪽 테두리 1px을 뺐다
        "px-[23px] py-[19px]",
        // Figma 1766:279148 그림자 0 4px 16px #eff0f0 50%는 shadow-drop-neutral-3(30%)과 투명도가 달라 임의 값을 쓴다
        "shadow-[0_4px_16px_0_#eff0f080]",
      )}
    >
      {/* Figma 1766:279150 행 위쪽 여백 2px(pad 2,0,0,0)으로 카드 높이 116px을 맞춘다. --umc-spacing-padding-2 토큰이 없어 --umc-spacing-2를 쓴다 */}
      <div className="flex items-start justify-between gap-(--umc-spacing-gap-16) pt-(--umc-spacing-2)">
        <div className="flex min-w-0 items-center gap-(--umc-spacing-gap-16)">
          {notice.schoolLogoUrl ? (
            <img
              alt=""
              className="size-[60px] shrink-0 rounded-(--umc-radius-full) border border-neutral-weaker-100 object-cover"
              src={notice.schoolLogoUrl}
            />
          ) : (
            <div
              aria-hidden="true"
              className="size-[60px] shrink-0 rounded-(--umc-radius-full) border border-neutral-weaker-100 bg-fill-neutral-strong-200"
            />
          )}

          <div className="flex min-w-0 flex-col gap-(--umc-spacing-gap-8)">
            <div className="flex flex-col gap-[2px]">
              <h2 className="text-label-3-semibold text-neutral-strong-800">
                {notice.title}
              </h2>
              {/* Figma 1766:279148 모집 기간 13px/150% regular는 대응하는 body-4-regular 유틸이 없어 임의 값을 쓴다 */}
              <p className="font-normal text-[13px] text-placeholder leading-[1.5]">
                {formatNoticePeriod(
                  notice.schedule.documentStart,
                  notice.schedule.documentEnd,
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

        {/* Figma 1766:279148 시안에는 마감 공고에도 "모집 마감 D-10"으로 되어 있으나 마감 상태와 모순되어 "모집 마감"으로 표기한다 (디자이너 확인 필요) */}
        <Tag className="shrink-0" color="brand" size="sm" variant="weak">
          모집 마감
        </Tag>
      </div>
    </article>
  )
}
