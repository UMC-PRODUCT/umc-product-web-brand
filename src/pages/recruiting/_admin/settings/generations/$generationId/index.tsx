import { useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { CheckCircleIcon, WarningIcon } from "@umc-product/icons"
import { Button, useToast } from "@umc-product/react"
import { useEffect, useState } from "react"

import {
  getErrorStatus,
  getServerErrorCode,
  getServerErrorMessage,
} from "@/api/errors"
import { generationApi } from "@/api/generation.api"
import {
  generationDetailQuery,
  generationKeys,
  selectGenerationDetailRoleId,
} from "@/api/generation.queries"
import {
  type Generation,
  type GenerationDetail,
  type GenerationUpdateInput,
} from "@/api/generation.types"
import { myInfoQuery } from "@/api/member.queries"
import { GENERATION_LIST_PATH } from "@/components/recruiting/adminNavigation"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { useGenerationNumber } from "@/components/recruiting/useGenerationNumber"
import { getSettingsAccess } from "@/pages/recruiting/-permission/permission"
import { cn } from "@/utils/cn"

import {
  GENERATION_DELETE_FAILED_MESSAGE,
  GENERATION_DELETED_MESSAGE,
  GENERATION_TOAST_WIDTH,
  GenerationInfoForm,
  getActionErrorMessage,
} from "../-components/GenerationInfoForm"
import { type GenerationFormValues } from "../-components/generationForm"
import { curriculumKeys } from "./curriculum/-api/curriculum.queries"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/",
)({
  component: GenerationPage,
})

// 시안은 수정·삭제를 모두 안내한다. 서버가 막은 동작은 안내에서 뺀다
const DESCRIPTION = {
  editAndDelete: "생성된 기수의 정보를 확인하고 수정하거나 삭제할 수 있어요.",
  edit: "생성된 기수의 정보를 확인하고 수정할 수 있어요.",
  delete: "생성된 기수의 정보를 확인하고 삭제할 수 있어요.",
  read: "생성된 기수의 정보를 확인할 수 있어요.",
}

const GENERATION_LOADING_MESSAGE = "기수 정보를 불러오고 있어요."
const GENERATION_LOAD_FAILED_MESSAGE =
  "기수 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."
const GENERATION_REFRESH_FAILED_MESSAGE =
  "최신 기수 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."
const GENERATION_FORBIDDEN_MESSAGE = "이 기수 정보를 볼 권한이 없어요."
const GENERATION_NOT_FOUND_MESSAGE = "기수를 찾을 수 없어요."

function getDescription(canEdit: boolean, canDelete: boolean): string {
  if (canEdit && canDelete) return DESCRIPTION.editAndDelete
  if (canEdit) return DESCRIPTION.edit
  if (canDelete) return DESCRIPTION.delete
  return DESCRIPTION.read
}

// 저장하는 사이 기수의 잠금 상태나 파트가 바뀌어, 다시 보내도 같은 이유로 거절되는 오류
const STALE_GENERATION_ERRORS: ReadonlySet<string> = new Set([
  // 운영 중인 기수의 정보 수정
  "ORGANIZATION-0101",
  // 이미 시작된 리크루팅의 시작일 변경
  "ORGANIZATION-0108",
  // 종료된 기수 설정 변경
  "ORGANIZATION-0109",
  // 기수에 없는 파트
  "RECRUITING-0601",
  // 리크루팅이 시작된 뒤의 파트 삭제
  "RECRUITING-0602",
])

// 상세 응답에서 폼이 쓰는 아홉 칸만 넘긴다
function toFormValues(detail: GenerationDetail): GenerationFormValues {
  return {
    generation: detail.generation,
    startDate: detail.startDate,
    startTime: detail.startTime,
    endDate: detail.endDate,
    endTime: detail.endTime,
    recruitingStartDate: detail.recruitingStartDate,
    recruitingStartTime: detail.recruitingStartTime,
    recruitingEndDate: detail.recruitingEndDate,
    recruitingEndTime: detail.recruitingEndTime,
  }
}

function GenerationPage() {
  const { viewer } = Route.useRouteContext()
  const { generationId } = Route.useParams()
  const generation = useGenerationNumber(generationId)
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const { data: me } = useQuery(myInfoQuery())
  // 내 정보를 받기 전에는 undefined라 상세 요청을 건너뛴다
  const challengerRoleId = me
    ? selectGenerationDetailRoleId(me, generationId)
    : undefined
  const {
    data: detail,
    isPending,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery(generationDetailQuery(generationId, challengerRoleId))
  const refreshGenerations = () =>
    queryClient.invalidateQueries({ queryKey: generationKeys.all })

  // SUPER_ADMIN, HQ_LEAD만 편집 메뉴를 갖는다 (permission.ts의 generations 표).
  const hasEditRole = getSettingsAccess(viewer, "generations") === "edit"
  // 수정·삭제 가능 여부는 서버 응답을 따른다. 설정이 닫힌 과거 기수(Figma 2599:144174)와
  // 운영 중인 기수의 제한도 서버가 can*에 반영해 보내므로 화면이 시각을 다시 계산하지 않는다
  const canEdit = detail ? hasEditRole && detail.canEdit : false
  const canEditRecruitingStart = detail
    ? hasEditRole && detail.canEditRecruitingStart
    : false
  const canEditParts = detail ? hasEditRole && detail.canEditParts : false
  const canDeleteParts = detail ? hasEditRole && detail.canDeleteParts : false
  const canDelete = detail ? hasEditRole && detail.canDelete : false
  // 운영 중인 기수는 정보를 못 고쳐도 파트는 더하고 고칠 수 있다
  const canEditAny = canEdit || canEditParts
  const description = detail
    ? getDescription(canEditAny, canDelete)
    : getDescription(hasEditRole, hasEditRole)
  const titleGeneration = detail?.generation ?? generation

  // 그사이 리크루팅이 시작됐거나 파트가 사라져 저장이 거절되면 상세를 다시 받고,
  // 폼도 서버 값으로 다시 그려 지금은 보낼 수 없는 값이 남지 않게 한다.
  // 이미 있는 기수 번호(409 ORGANIZATION-0028)처럼 고쳐서 다시 저장할 수 있는 오류는 입력을 그대로 둔다.
  // 토스트는 서버 문구를 그대로 보여 준다 (폼이 띄운다)
  const [conflictCount, setConflictCount] = useState(0)
  // 거절된 뒤의 상세 재조회까지 실패하면 캐시가 오래된 값이라 폼을 되돌리지 않고,
  // "다시 시도"로 최신 값을 받은 때에 되돌린다
  const [resetOnRefetch, setResetOnRefetch] = useState(false)
  useEffect(() => {
    if (!resetOnRefetch || isError) return
    setResetOnRefetch(false)
    setConflictCount((count) => count + 1)
  }, [resetOnRefetch, isError])

  // 지운 파트의 커리큘럼은 서버에서 함께 사라지므로 캐시도 비운다.
  // 직책 ID가 기수 화면과 다르게 골라질 수 있어 기수 ID와 partId만 맞춘다
  const removeDeletedPartCurricula = (deletedIds: readonly string[]) => {
    if (deletedIds.length === 0) return
    queryClient.removeQueries({
      queryKey: curriculumKeys.all,
      predicate: ({ queryKey }) =>
        queryKey[1] === generationId &&
        queryKey[3] === "part" &&
        deletedIds.includes(String(queryKey[4])),
    })
  }

  const saveGeneration = async (input: GenerationUpdateInput) => {
    try {
      await generationApi.update(generationId, challengerRoleId ?? null, input)
    } catch (saveError) {
      const code = getServerErrorCode(saveError)
      if (code && STALE_GENERATION_ERRORS.has(code)) {
        // invalidateQueries는 재조회가 실패해도 오류를 던지지 않아 결과를 직접 확인한다
        await refreshGenerations()
        const refreshed = queryClient.getQueryState(
          generationKeys.detail(generationId, challengerRoleId),
        )
        if (refreshed?.status === "error") setResetOnRefetch(true)
        else setConflictCount((count) => count + 1)
      }
      throw saveError
    }
    removeDeletedPartCurricula(input.parts?.deletedIds ?? [])
    await refreshGenerations()
  }

  const removeGeneration = async () => {
    try {
      await generationApi.remove(generationId, challengerRoleId ?? null)
      // 삭제한 기수의 상세 캐시를 비우고 목록 캐시에서도 즉시 빼서 재조회 전에 지운 카드가 보이지 않게 한다
      queryClient.removeQueries({
        queryKey: generationKeys.detail(generationId, challengerRoleId),
      })
      queryClient.setQueriesData<Generation[]>(
        { queryKey: [...generationKeys.all, "list"] },
        (old) => old?.filter((item) => item.id !== generationId),
      )
      // Figma 1788:115752 4-1. 삭제하기 클릭시 _ Toast: Toast Bottom Type=Error, 채운 체크 아이콘, 닫기 버튼
      toast.show({
        message: GENERATION_DELETED_MESSAGE,
        color: "error",
        icon: <CheckCircleIcon weight="fill" />,
        width: GENERATION_TOAST_WIDTH,
      })
      await navigate({ to: GENERATION_LIST_PATH })
      await refreshGenerations()
    } catch (deleteError) {
      toast.show({
        message: getActionErrorMessage(
          deleteError,
          GENERATION_DELETE_FAILED_MESSAGE,
        ),
        color: "error",
        icon: <WarningIcon weight="fill" />,
        width: GENERATION_TOAST_WIDTH,
      })
      // 그사이 리크루팅이 시작되는 등 지울 수 없게 됐으면 삭제 버튼이 남지 않게 상세를 다시 받는다
      if (getErrorStatus(deleteError) === 409) await refreshGenerations()
    }
  }

  const renderBody = () => {
    const status = isError ? getErrorStatus(error) : undefined
    const isTerminalError = status === 403 || status === 404
    // 최초 조회 실패이거나 재조회 중 권한 상실(403)·삭제(404)된 경우에만 폼 대신 오류 화면을 보여 준다
    if (isError && (!detail || isTerminalError)) {
      const message =
        status === 403
          ? (getServerErrorMessage(error) ?? GENERATION_FORBIDDEN_MESSAGE)
          : status === 404
            ? (getServerErrorMessage(error) ?? GENERATION_NOT_FOUND_MESSAGE)
            : GENERATION_LOAD_FAILED_MESSAGE
      return (
        <div
          className="flex flex-col items-start gap-(--umc-spacing-gap-12) px-(--umc-spacing-padding-12)"
          role="alert"
        >
          <p className="text-body-3-regular text-neutral-medium-600">
            {message}
          </p>
          {isTerminalError ? (
            <Button
              color="neutral"
              onClick={() => void navigate({ to: GENERATION_LIST_PATH })}
              size="md"
              variant="weak"
            >
              기수 목록으로 돌아가기
            </Button>
          ) : (
            <Button
              color="neutral"
              isLoading={isRefetching}
              onClick={() => void refetch()}
              size="md"
              variant="weak"
            >
              다시 시도
            </Button>
          )}
        </div>
      )
    }
    if (isPending || !detail) {
      return (
        <p
          className="px-(--umc-spacing-padding-12) text-body-3-regular text-neutral-medium-600"
          role="status"
        >
          {GENERATION_LOADING_MESSAGE}
        </p>
      )
    }
    return (
      // 기수 번호를 바꿔 저장한 뒤 상세·목록이 다시 조회돼도 폼을 다시 마운트하지 않아야
      // 입력 중인 값이 남는다.
      // 재조회가 5xx·네트워크 오류로 실패해도 같은 트리 구조 안에서 폼을 유지한다
      <>
        {isError && (
          <div
            className="flex items-center justify-between gap-(--umc-spacing-gap-12) rounded-(--umc-radius-12) border border-neutral-weaker-100 bg-white px-(--umc-spacing-padding-16) py-(--umc-spacing-padding-12)"
            role="alert"
          >
            <p className="text-body-3-regular text-neutral-medium-600">
              {GENERATION_REFRESH_FAILED_MESSAGE}
            </p>
            <Button
              color="neutral"
              isLoading={isRefetching}
              onClick={() => void refetch()}
              size="sm"
              variant="weak"
            >
              다시 시도
            </Button>
          </div>
        )}
        <GenerationInfoForm
          canDelete={canDelete}
          canEdit={canEdit}
          canDeleteParts={canDeleteParts}
          canEditParts={canEditParts}
          canEditRecruitingStart={canEditRecruitingStart}
          initialParts={detail.parts}
          initialValues={toFormValues(detail)}
          // 서버가 고칠 수 없다고 알려 준 칸에 저장되지 않을 값이 남지 않도록, 잠금 상태가 바뀌거나 저장이 충돌하면 서버 값으로 다시 그린다.
          // canDeleteParts는 넣지 않는다. 저장된 파트를 지울 수 없게 돼도 사용자가 고친 값은 그대로 두어야 한다
          key={`${generationId}-${canEdit}-${canEditRecruitingStart}-${canEditParts}-${conflictCount}`}
          onDelete={removeGeneration}
          onSave={saveGeneration}
        />
      </>
    )
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32)",
        // Figma (중앙) 설정-기수 관리 Contents Area: 48 64 80 64
        "px-[64px] pt-(--umc-spacing-padding-48) pb-[80px]",
      )}
    >
      {/* 시안의 제목은 기수 이름("11기"). 기수 번호를 모르면 메뉴 이름을 쓴다 */}
      <RecruitingPageHeader
        description={description}
        title={titleGeneration ? `${titleGeneration}기` : "기수 관리"}
      />
      {renderBody()}
    </div>
  )
}
