import { queryOptions, skipToken } from "@tanstack/react-query"

import { selectChallengerRoleId } from "./challengerRole"
import { generationApi } from "./generation.api"
import { type Generation } from "./generation.types"
import { type MyInfo } from "./member.types"

// 기수 목록·생성은 특정 기수에 대한 요청이 아니므로 활성 기수 ID로 직책 ID를 고른다.
// 활성 기수 정보가 없어도 슈퍼 관리자면 null(통과), 아니면 null(서버 403)로 내려간다
export function selectGenerationListRoleId(me: MyInfo): string | null {
  return selectChallengerRoleId(me, me.currentGisuMemberInfo?.gisuId ?? "")
}

// 기수 관리 화면(상세·수정·삭제)에 넘길 직책 ID.
// 슈퍼 관리자는 null(쿼리 생략), 대상 기수에 직책이 있으면 그 직책을 쓴다.
// 총괄·부총괄은 대상 기수에 직책이 없어도 자기 총괄 직책으로 볼 수 있어(서버 정책) 그 직책으로 대신한다
const CENTRAL_LEAD_ROLE_PRIORITY = [
  "CENTRAL_PRESIDENT",
  "CENTRAL_VICE_PRESIDENT",
] as const

export function selectGenerationDetailRoleId(
  me: MyInfo,
  gisuId: string,
): string | null {
  if (me.isSuperAdmin) return null
  const roleInGisu = selectChallengerRoleId(me, gisuId)
  if (roleInGisu !== null) return roleInGisu
  for (const roleType of CENTRAL_LEAD_ROLE_PRIORITY) {
    const role = me.challengerRoles.find((item) => item.roleType === roleType)
    if (role) return role.id
  }
  return null
}

// 기수 목록은 기수 설정, 새 기수 생성, 기수 관리 화면과 설정 사이드바가 함께 쓰므로 src/api에 둔다
export const generationKeys = {
  all: ["generation"] as const,
  list: (challengerRoleId: string | null | undefined) =>
    [...generationKeys.all, "list", challengerRoleId] as const,
  detail: (gisuId: string, challengerRoleId: string | null | undefined) =>
    [...generationKeys.all, "detail", gisuId, challengerRoleId] as const,
  // 기수를 만들거나 고치거나 지우면 만들 수 있는 시점이 바뀌므로 all 아래에 둔다
  creationEligibility: (challengerRoleId: string | null | undefined) =>
    [...generationKeys.all, "creation-eligibility", challengerRoleId] as const,
}

// 내 정보가 아직 없어 challengerRoleId가 undefined일 때는 요청하지 않는다
export const generationListQuery = (
  challengerRoleId: string | null | undefined,
) =>
  queryOptions({
    queryKey: generationKeys.list(challengerRoleId),
    queryFn:
      challengerRoleId === undefined
        ? skipToken
        : () => generationApi.list(challengerRoleId),
  })

// 내 정보가 아직 없어 challengerRoleId가 undefined일 때는 요청하지 않는다
export const generationDetailQuery = (
  gisuId: string,
  challengerRoleId: string | null | undefined,
) =>
  queryOptions({
    queryKey: generationKeys.detail(gisuId, challengerRoleId),
    queryFn:
      challengerRoleId === undefined
        ? skipToken
        : () => generationApi.detail(gisuId, challengerRoleId),
  })

// 내 정보가 아직 없어 challengerRoleId가 undefined일 때는 요청하지 않는다
export const generationCreationEligibilityQuery = (
  challengerRoleId: string | null | undefined,
) =>
  queryOptions({
    queryKey: generationKeys.creationEligibility(challengerRoleId),
    queryFn:
      challengerRoleId === undefined
        ? skipToken
        : () => generationApi.creationEligibility(challengerRoleId),
  })

// 기수 입력칸 아래 안내("현재 마지막 기수는 11기예요.")에 쓰는 가장 큰 기수 번호. 기수가 없으면 빈 문자열
export function getLastGeneration(generations: Generation[]): string {
  const numbers = generations.map((item) => Number(item.generation))
  return numbers.length > 0 ? String(Math.max(...numbers)) : ""
}
