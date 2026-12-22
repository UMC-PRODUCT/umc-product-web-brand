import { StatusTag } from "@umc-product/react"

import { type ApplicationResult } from "@/api/myApplication.types"

import { RESULT_TAG } from "./ApplicationResultInfo"
import { formatSubmittedAt } from "./applicationDate"

interface SubmittedCaptionProps {
  submittedAt: string | null
  // 지원한 공고 상세를 불러오지 못하면 결과를 알 수 없다
  result?: ApplicationResult
}

// Figma 2210:341440 지원 Caption: 제출 시각과 결과. 간격 12와 글자 모양은 디자인 시스템 FormHeader가 정한다
export function SubmittedCaption({
  submittedAt,
  result,
}: SubmittedCaptionProps) {
  const tag = result && RESULT_TAG[result]

  return (
    <>
      {submittedAt && (
        <span className="flex gap-(--umc-spacing-gap-6)">
          <time dateTime={submittedAt}>{formatSubmittedAt(submittedAt)}</time>{" "}
          <span>제출됨</span>
        </span>
      )}
      {tag && (
        // 인스턴스 값: 합격 색이 목록(Brand)과 달리 Text/Success다
        <StatusTag color={tag.color === "brand" ? "success" : tag.color}>
          {tag.label}
        </StatusTag>
      )}
    </>
  )
}
