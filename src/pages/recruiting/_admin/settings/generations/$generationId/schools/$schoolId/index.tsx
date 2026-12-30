import { useQueryClient } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { CheckCircleIcon, WarningIcon } from "@umc-product/icons"
import { Button, useToast } from "@umc-product/react"

import {
  SchoolDeleteConflictError,
  SchoolNotFoundError,
  SchoolRevisionConflictError,
} from "@/api/school.api"
import { type SchoolInput } from "@/api/school.types"
import { useAdminBreadcrumbs } from "@/components/recruiting/adminBreadcrumbs"
import { RecruitingPageHeader } from "@/components/recruiting/RecruitingPageHeader"
import { getSettingsAccess } from "@/pages/recruiting/-permission/permission"
import { cn } from "@/utils/cn"

import { chapterKeys } from "../../chapters/-api/chapters.queries"
import { schoolKeys } from "../-api/schools.queries"
import { useSchoolActions, useSchoolDetail } from "../-api/useSchools"
import {
  SCHOOL_DELETE_ASSIGNED_MESSAGE,
  SCHOOL_DELETE_CONFLICT_MESSAGE,
  SCHOOL_DELETE_FAILED_MESSAGE,
  SCHOOL_DELETED_MESSAGE,
  SCHOOL_TOAST_WIDTH,
  SCHOOL_UPDATED_MESSAGE,
  SchoolInfoForm,
} from "../-components/SchoolInfoForm"
import { toSchoolFormValues } from "../-components/schoolForm"

export const Route = createFileRoute(
  "/recruiting/_admin/settings/generations/$generationId/schools/$schoolId/",
)({
  component: SchoolDetailPage,
})

function getDeleteErrorMessage(
  error: unknown,
  chapterId: string | null,
): string {
  if (error instanceof SchoolRevisionConflictError) {
    return SCHOOL_DELETE_CONFLICT_MESSAGE
  }
  if (error instanceof SchoolDeleteConflictError) {
    if (chapterId !== null) return SCHOOL_DELETE_ASSIGNED_MESSAGE
    return error.message || SCHOOL_DELETE_FAILED_MESSAGE
  }
  return SCHOOL_DELETE_FAILED_MESSAGE
}

function SchoolDetailPage() {
  const { viewer } = Route.useRouteContext()
  const { generationId, schoolId } = Route.useParams()
  const navigate = useNavigate()
  const toast = useToast()
  const queryClient = useQueryClient()
  const layoutBreadcrumbs = useAdminBreadcrumbs() ?? []
  const { data, isPending, error } = useSchoolDetail(generationId, schoolId)
  // 일시적인 재조회 실패는 캐시한 상세로 폼을 유지한다. 학교가 지워져 찾을 수 없으면 캐시가 있어도 안내로 바꾼다
  const isNotFound = error instanceof SchoolNotFoundError
  const { update, remove, reload } = useSchoolActions(generationId)

  const canEdit = data?.canEdit ?? false
  // 학교 삭제는 학교 관리 화면 전체를 편집할 수 있는 권한에만 둔다. 본인 학교만 고칠 수 있으면 삭제 버튼이 없다 (Figma 소속 학교 상세)
  const canDelete = getSettingsAccess(viewer, "schools") === "edit"
  // 등록·수정 화면은 모두 "학교 등록", 읽기 전용 화면(Figma 2032:257628)은 "학교 정보"를 제목으로 쓴다
  const title = canEdit ? "학교 등록" : "학교 정보"

  // 지부 관리 화면은 지부 배정 응답의 학교 이름·목록을 쓰므로 학교가 바뀌면 그 캐시도 무효화한다
  const refreshSchools = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: schoolKeys.all }),
      queryClient.invalidateQueries({
        queryKey: chapterKeys.list(generationId),
      }),
    ])

  const goToList = () =>
    navigate({
      to: "/recruiting/settings/generations/$generationId/schools",
      params: { generationId },
    })

  const updateSchool = async (input: SchoolInput) => {
    try {
      await update(schoolId, input, data?.revision ?? null)
    } catch (updateError) {
      // 최신 상세를 받아야 폼이 고치지 않은 칸을 바꾸고 새 편집 버전으로 다시 저장할 수 있다
      if (updateError instanceof SchoolRevisionConflictError) {
        await reload(schoolId)
      }
      throw updateError
    }
    await refreshSchools()
    // Figma 학교 정보 수정 완료 토스트: 목록 위에 Type=Primary, 채운 체크 아이콘
    toast.show({
      message: SCHOOL_UPDATED_MESSAGE,
      icon: <CheckCircleIcon weight="fill" />,
      width: SCHOOL_TOAST_WIDTH,
    })
    await goToList()
  }

  const removeSchool = async () => {
    try {
      await remove(schoolId, data?.revision ?? null)
    } catch (deleteError) {
      let shownError: unknown = deleteError
      if (deleteError instanceof SchoolRevisionConflictError) {
        // 바뀐 내용을 보고 다시 판단하도록 최신 상세만 받고, 자동으로 다시 삭제하지 않는다
        try {
          await reload(schoolId)
        } catch (reloadError) {
          shownError = reloadError
        }
      }
      toast.show({
        message: getDeleteErrorMessage(shownError, data?.chapterId ?? null),
        color: "error",
        icon: <WarningIcon weight="fill" />,
        width: SCHOOL_TOAST_WIDTH,
      })
      return
    }
    // 보고 있는 상세 쿼리를 바로 다시 부르면 목록으로 가기 전에 "학교를 찾을 수 없어요."가 잠깐 보인다.
    // 무효 표시만 하고, 목록과 상세는 다시 열 때 불러온다
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: schoolKeys.all,
        refetchType: "none",
      }),
      queryClient.invalidateQueries({
        queryKey: chapterKeys.list(generationId),
        refetchType: "none",
      }),
    ])
    // Figma 학교 정보 삭제 토스트: 목록 위에 Type=Error, 채운 체크 아이콘
    toast.show({
      message: SCHOOL_DELETED_MESSAGE,
      color: "error",
      icon: <CheckCircleIcon weight="fill" />,
      width: SCHOOL_TOAST_WIDTH,
    })
    await goToList()
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-(--umc-spacing-gap-32)",
        // Figma 설정 - 학교 등록·상세 Contents Area: 40 60 80 32
        "pt-(--umc-spacing-padding-40) pr-[60px] pb-[80px] pl-(--umc-spacing-padding-32)",
      )}
    >
      <RecruitingPageHeader
        breadcrumbs={[...layoutBreadcrumbs, { label: title }]}
        title={title}
      />
      {!data && isPending ? (
        <p
          className="py-16 text-center text-body-1-medium text-neutral-weak-500"
          role="status"
        >
          학교 정보를 불러오고 있어요.
        </p>
      ) : !data || isNotFound ? (
        <div className="flex flex-col items-center gap-(--umc-spacing-gap-16) py-16">
          <p
            className="text-center text-body-1-medium text-neutral-weak-500"
            role="alert"
          >
            {isNotFound
              ? "학교를 찾을 수 없어요."
              : "학교 정보를 불러오지 못했어요. 잠시 후 다시 시도해 주세요."}
          </p>
          <Button
            color="neutral"
            onClick={() => void goToList()}
            size="sm"
            variant="weak"
          >
            학교 목록으로 돌아가기
          </Button>
        </div>
      ) : (
        <SchoolInfoForm
          canDelete={canDelete}
          canEdit={canEdit}
          initialValues={toSchoolFormValues(data)}
          key={schoolId}
          mode="edit"
          onConfirm={() => void goToList()}
          onDelete={canDelete ? removeSchool : undefined}
          onSubmit={updateSchool}
          revision={data.revision}
        />
      )}
    </div>
  )
}
