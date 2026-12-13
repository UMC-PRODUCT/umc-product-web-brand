import { useQuery, useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { CheckCircleIcon, WarningIcon } from "@umc-product/icons"
import { Button, useToast } from "@umc-product/react"

import { getErrorStatus, getServerErrorMessage } from "@/api/errors"
import { generationApi } from "@/api/generation.api"
import {
  generationDetailQuery,
  generationKeys,
  getLastGeneration,
  selectGenerationDetailRoleId,
} from "@/api/generation.queries"
import {
  type GenerationDetail,
  type GenerationUpdateInput,
} from "@/api/generation.types"
import {
  cancelGenerationDelete,
  GENERATION_UNDO_DELETE_DELAY_MS,
  scheduleGenerationDelete,
} from "@/api/generationDeleteQueue"
import { myInfoQuery } from "@/api/member.queries"
import { GENERATION_LIST_PATH } from "@/components/recruiting/adminNavigation"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { useGenerationList } from "@/components/recruiting/useGenerationList"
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

// 상세 응답에서 폼이 쓰는 다섯 칸만 넘긴다
function toFormValues(detail: GenerationDetail): GenerationFormValues {
  return {
    generation: detail.generation,
    startDate: detail.startDate,
    startTime: detail.startTime,
    endDate: detail.endDate,
    endTime: detail.endTime,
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
  const { data: generations } = useGenerationList()
  const refreshGenerations = () =>
    queryClient.invalidateQueries({ queryKey: generationKeys.all })

  // SUPER_ADMIN, HQ_LEAD만 편집 메뉴를 갖는다 (permission.ts의 generations 표).
  // 그 안에서 운영 중인 기수(수정 불가)와 활동이 끝난 기수(삭제 불가)는 서버가 막는다
  const hasEditRole = getSettingsAccess(viewer, "generations") === "edit"
  const canEdit = detail ? hasEditRole && detail.canEdit : false
  const canEditParts = detail ? hasEditRole && detail.canEditParts : false
  const canDelete = detail ? hasEditRole && detail.canDelete : false
  // 운영 중인 기수는 정보를 못 고쳐도 파트 이름은 고칠 수 있다
  const canEditAny =
    canEdit || (canEditParts && (detail?.parts.length ?? 0) > 0)
  const description = detail
    ? getDescription(canEditAny, canDelete)
    : getDescription(hasEditRole, hasEditRole)
  const titleGeneration = detail?.generation ?? generation

  const saveGeneration = async (input: GenerationUpdateInput) => {
    await generationApi.update(generationId, challengerRoleId ?? null, input)
    await refreshGenerations()
  }

  const removeGeneration = async () => {
    const roleId = challengerRoleId ?? null
    let undoToastId: string | undefined
    // 서버에 복구 API가 없어 되돌리기 토스트가 떠 있는 동안 삭제 요청을 미룬다
    scheduleGenerationDelete({
      gisuId: generationId,
      onCommit: async () => {
        // 마우스를 올려 토스트가 더 오래 떠 있어도 요청을 보낸 뒤에는 되돌리기를 내린다
        if (undoToastId !== undefined) toast.close(undoToastId)
        await generationApi.remove(generationId, roleId)
        await refreshGenerations()
      },
      onError: (deleteError) => {
        toast.show({
          message: getActionErrorMessage(
            deleteError,
            GENERATION_DELETE_FAILED_MESSAGE,
          ),
          color: "error",
          icon: <WarningIcon weight="fill" />,
          width: GENERATION_TOAST_WIDTH,
        })
        void refreshGenerations()
      },
    })
    // Figma 4-1. 삭제하기 클릭시 _ Toast: Toast Bottom Type=Error, 채운 체크 아이콘, "되돌리기" 버튼
    undoToastId = toast.show({
      message: GENERATION_DELETED_MESSAGE,
      color: "error",
      icon: <CheckCircleIcon weight="fill" />,
      duration: GENERATION_UNDO_DELETE_DELAY_MS,
      action: {
        label: "되돌리기",
        onClick: () => {
          // 삭제 요청을 보내기 전이면 취소하고 보던 기수 관리 화면으로 돌아온다
          if (cancelGenerationDelete(generationId)) {
            void navigate({
              to: "/recruiting/settings/generations/$generationId",
              params: { generationId },
            })
          }
        },
      },
      width: GENERATION_TOAST_WIDTH,
    })
    await navigate({ to: GENERATION_LIST_PATH })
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
          canEditParts={canEditParts}
          initialParts={detail.parts}
          initialValues={toFormValues(detail)}
          key={generationId}
          lastGeneration={generations ? getLastGeneration(generations) : ""}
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
