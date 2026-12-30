import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useMemo } from "react"

import { selectGenerationDetailRoleId } from "@/api/generation.queries"
import { myInfoQuery } from "@/api/member.queries"
import { schoolApi } from "@/api/school.api"
import {
  type SchoolDetail,
  type SchoolInput,
  type SchoolSummary,
} from "@/api/school.types"

import { schoolDetailQuery, schoolKeys, schoolsQuery } from "./schools.queries"

// 학교 API는 기수 관리 화면과 같은 기준으로 직책 ID를 고른다 (슈퍼 관리자 null, 총괄은 자기 직책으로 대신).
// 내 정보를 받기 전에는 undefined라 요청하지 않는다
function useSchoolRoleId(generationId: string) {
  const { data: me, isError } = useQuery(myInfoQuery())
  const challengerRoleId = me
    ? selectGenerationDetailRoleId(me, generationId)
    : undefined
  return { challengerRoleId, isMyInfoError: isError }
}

export interface SchoolListResult {
  data: SchoolSummary[] | undefined
  isPending: boolean
  isError: boolean
}

export function useSchoolList(generationId: string): SchoolListResult {
  const { challengerRoleId, isMyInfoError } = useSchoolRoleId(generationId)
  const query = useQuery(schoolsQuery(generationId, challengerRoleId))
  const isError = isMyInfoError || query.isError
  return {
    data: query.data,
    isPending: !isError && query.isPending,
    isError,
  }
}

export interface SchoolDetailResult {
  data: SchoolDetail | undefined
  isPending: boolean
  isError: boolean
  error: unknown
}

export function useSchoolDetail(
  generationId: string,
  schoolId: string,
): SchoolDetailResult {
  const { challengerRoleId, isMyInfoError } = useSchoolRoleId(generationId)
  const query = useQuery(
    schoolDetailQuery(generationId, schoolId, challengerRoleId),
  )
  const isError = isMyInfoError || query.isError
  return {
    data: query.data,
    isPending: !isError && query.isPending,
    isError,
    error: query.error,
  }
}

export interface SchoolActions {
  create: (input: SchoolInput) => Promise<void>
  // revision은 화면이 보고 있는 상세의 편집 버전이다. 저장하면 상세 캐시를 새 버전으로 바꾼다
  update: (
    schoolId: string,
    input: SchoolInput,
    revision: string | null,
  ) => Promise<void>
  remove: (schoolId: string, revision: string | null) => Promise<void>
  // 편집 버전 충돌 뒤 최신 상세를 다시 받는다. 받지 못하면 오류를 던진다
  reload: (schoolId: string) => Promise<void>
}

// 등록·수정·삭제. 저장 결과와 충돌 뒤 재조회 말고 다른 캐시의 무효화는 화면이 한다.
// 직책 ID는 요청 시점에 내 정보 캐시에서 고르고, 캐시가 없으면 내 정보를 먼저 받는다
export function useSchoolActions(generationId: string): SchoolActions {
  const queryClient = useQueryClient()

  return useMemo(() => {
    const resolveRoleId = async () =>
      selectGenerationDetailRoleId(
        await queryClient.ensureQueryData(myInfoQuery()),
        generationId,
      )

    return {
      create: async (input) =>
        schoolApi.create(generationId, await resolveRoleId(), input),
      update: async (schoolId, input, revision) => {
        const saved = await schoolApi.update(
          generationId,
          await resolveRoleId(),
          schoolId,
          input,
          revision,
        )
        const { queryKey } = schoolDetailQuery(generationId, schoolId, null)
        // 저장 전에 시작한 조회가 늦게 끝나면 캐시를 옛 편집 버전으로 되돌리므로 먼저 취소한다
        await queryClient.cancelQueries({ queryKey })
        // 수정 응답에는 인원과 수정 권한이 없어 기존 값에 합친다
        queryClient.setQueryData(
          queryKey,
          (current) => current && { ...current, ...saved },
        )
      },
      remove: async (schoolId, revision) =>
        schoolApi.remove(
          generationId,
          await resolveRoleId(),
          schoolId,
          revision,
        ),
      reload: async (schoolId) => {
        await Promise.all([
          queryClient.refetchQueries(
            { queryKey: schoolKeys.detail(generationId, schoolId) },
            { throwOnError: true },
          ),
          // 이름이나 로고가 바뀌었을 수 있어 목록은 다시 열 때 받게 한다
          queryClient.invalidateQueries({
            queryKey: schoolKeys.list(generationId),
          }),
        ])
      },
    }
  }, [queryClient, generationId])
}
