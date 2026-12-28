import { type ChallengerTrack } from "./applicationForm.types"
import { type NoticePart } from "./notice.types"

// 공고의 모집 파트(NoticePart)와 지원 파트(ChallengerTrack)의 대응. 순서는 지원서의 희망 파트 순서(PM, Design, Web PE, Mobile PE)다
export const NOTICE_PART_TO_TRACK: Record<NoticePart, ChallengerTrack> = {
  pm: "PLAN",
  design: "DESIGN",
  "web-pe": "WEB_PRODUCT_ENGINEER",
  "mobile-pe": "MOBILE_PRODUCT_ENGINEER",
}

// 화면에 없는 파트(Infra+ 등)는 null이다
export function toNoticePart(track: ChallengerTrack): NoticePart | null {
  const parts = Object.keys(NOTICE_PART_TO_TRACK) as NoticePart[]
  return parts.find((part) => NOTICE_PART_TO_TRACK[part] === track) ?? null
}

// 서버 recruitableTracks를 화면의 parts로 바꾼다. 화면에 없는 파트는 뺀다
export function toNoticeParts(
  tracks: readonly ChallengerTrack[],
): NoticePart[] {
  return tracks.map(toNoticePart).filter((part) => part !== null)
}

const TRACK_ORDER = Object.values(NOTICE_PART_TO_TRACK)

// 공고가 모집한 파트를 지원서 순서의 ChallengerTrack 목록으로 바꾼다. 지원한 파트는 목록에 없어도 포함한다
export function getRecruitedTracks(
  parts: readonly NoticePart[],
  appliedTrack: ChallengerTrack,
): ChallengerTrack[] {
  const tracks = new Set<ChallengerTrack>(
    parts.map((part) => NOTICE_PART_TO_TRACK[part]),
  )
  tracks.add(appliedTrack)
  const known = TRACK_ORDER.filter((track) => tracks.has(track))
  // 순서표에 없는 파트(Infra+ 등)는 뒤에 둔다
  const rest = [...tracks].filter((track) => !TRACK_ORDER.includes(track))
  return [...known, ...rest]
}
