import { type PartTagPart } from "@umc-product/react"

import { type ChallengerTrack } from "@/api/applicationForm.types"

// 희망 파트 라벨. Figma 2188:296047 희망 파트 선택지 (PM, Design, Web PE, Mobile PE)
export const TRACK_LABELS: Record<ChallengerTrack, string> = {
  PLAN: "PM",
  DESIGN: "Design",
  WEB_PRODUCT_ENGINEER: "Web PE",
  MOBILE_PRODUCT_ENGINEER: "Mobile PE",
  INFRA_PLUS: "Infra+",
}

// 디자인 시스템 PartTag가 그리는 파트. Infra+는 태그가 없다
const PART_TAG_PARTS: Partial<Record<ChallengerTrack, PartTagPart>> = {
  PLAN: "pm",
  DESIGN: "design",
  WEB_PRODUCT_ENGINEER: "web-pe",
  MOBILE_PRODUCT_ENGINEER: "mobile-pe",
}

export function getTrackLabel(track: ChallengerTrack): string {
  return TRACK_LABELS[track]
}

export function getPartTagPart(
  track: ChallengerTrack,
): PartTagPart | undefined {
  return PART_TAG_PARTS[track]
}

export function isChallengerTrack(value: unknown): value is ChallengerTrack {
  return typeof value === "string" && Object.hasOwn(TRACK_LABELS, value)
}
