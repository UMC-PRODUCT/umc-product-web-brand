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

import { schoolDetailQuery, schoolsQuery } from "./schools.queries"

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
  update: (schoolId: string, input: SchoolInput) => Promise<void>
  remove: (schoolId: string) => Promise<void>
}

// 등록·수정·삭제. 캐시 무효화는 화면이 한다.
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
      update: async (schoolId, input) =>
        schoolApi.update(generationId, await resolveRoleId(), schoolId, input),
      remove: async (schoolId) =>
        schoolApi.remove(generationId, await resolveRoleId(), schoolId),
    }
  }, [queryClient, generationId])
}
