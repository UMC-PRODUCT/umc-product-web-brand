import { PartTag, SectionHeader } from "@umc-product/react"
import { type ReactNode } from "react"

import { type NoticeDetail, type NoticePart } from "@/api/notice.types"
import { cn } from "@/utils/cn"

import { NoticeSchedule } from "./NoticeSchedule"
import { formatNoticeCreatedDate } from "./noticeDate"

interface NoticeDetailCardProps {
  notice: NoticeDetail
  // 제목 옆 파트. 기본은 공고의 모집 파트이고, 지원한 공고 상세는 지원한 파트만 넘긴다
  parts?: NoticePart[]
  // 제목 줄 오른쪽에 두는 상태 (지원한 공고 상세의 합격 여부와 모집 상태)
  headerAside?: ReactNode
}

// Figma 2188:285879 공고 상세 카드 (진행 중인 공고, 마감된 공고 상세, 지원한 공고 상세에서 함께 사용)
export function NoticeDetailCard({
  notice,
  parts = notice.parts,
  headerAside,
}: NoticeDetailCardProps) {
  return (
    <article
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32) rounded-(--umc-radius-14) border border-neutral-weaker-100 bg-fill-neutral-default",
        // Figma 2188:285879 카드 여백 34 32 42 32에서 안쪽 테두리 1px을 뺐다
        "pt-[33px] pr-[31px] pb-[41px] pl-[31px]",
      )}
    >
      <header className="flex items-start justify-between gap-(--umc-spacing-gap-8)">
        <div className="flex min-w-0 flex-col gap-(--umc-spacing-gap-6)">
          <div
            className={cn(
              "flex flex-wrap items-center gap-(--umc-spacing-gap-12)",
              // 지원한 공고 상세 인스턴스 값: 제목과 파트 간격 8 (Figma 2210:340780)
              headerAside && "gap-(--umc-spacing-gap-8)",
            )}
          >
            {/* 랜딩 인스턴스 값: 제목 22px, 색 Brand/Strong-800, 투명도 80% (Figma 2188:285881) */}
            <SectionHeader
              level={2}
              size="lg"
              title={
                <span className="text-brand-strong-800 text-title-1-semibold opacity-80">
                  {notice.title}
                </span>
              }
            />
            <div className="flex flex-wrap items-center gap-(--umc-spacing-gap-4)">
              {parts.map((part) => (
                <PartTag key={part} part={part} size="sm" variant="filled" />
              ))}
            </div>
          </div>
          {/* Figma 작성 일자 색 #656b6b(TealGray-600)은 코드 토큰 text-neutral-medium-600(#606262)과 값이 달라 코드 토큰을 따른다 */}
          <p className="px-(--umc-spacing-padding-6) text-body-2-regular text-neutral-medium-600">
            작성 일자 : {formatNoticeCreatedDate(notice.createdAt)}
          </p>
        </div>
        {headerAside}
      </header>

      <div className="flex flex-col gap-(--umc-spacing-gap-40)">
        {/* Figma 2188:285886 본문: 불릿 항목 사이 빈 줄 하나(16px × 145% = 23px), 제목 Body/1-Semibold + 본문 Body/1-Regular */}
        <ul className="flex list-disc flex-col gap-[23px] pl-[24px] text-neutral-medium-600">
          {notice.sections.map((section) => (
            <li key={section.title}>
              <p className="text-body-1-semibold">{section.title}</p>
              {section.lines.map((line) => (
                <p className="text-body-1-regular" key={line}>
                  {line}
                </p>
              ))}
            </li>
          ))}
        </ul>

        <NoticeSchedule notice={notice} />
      </div>
    </article>
  )
}
