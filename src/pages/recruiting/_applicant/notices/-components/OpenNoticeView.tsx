import { useLocation, useNavigate } from "@tanstack/react-router"
import { CheckCircleIcon, WarningIcon } from "@umc-product/icons"
import { Button, Dialog, useToast } from "@umc-product/react"
import { useState } from "react"

import { getApplyStatus } from "@/api/notice.api"
import { type RecruitmentNotice } from "@/api/notice.types"
import { hasStoredSsoToken } from "@/auth/sso-client"

import { NoticeDetailCard } from "./NoticeDetailCard"

// Figma 시안 끝의 쉼표는 오타로 보고 마침표로 정리한다
export const APPLY_CLOSED_TOAST_MESSAGE = "모집이 마감되어 지원할 수 없어요."
export const APPLY_CHECK_FAILED_TOAST_MESSAGE =
  "지원 가능 여부를 확인하지 못했어요. 다시 시도해 주세요."

function readHasStoredSsoToken(): boolean {
  try {
    return hasStoredSsoToken()
  } catch {
    // 등록되지 않은 origin에서는 SSO 클라이언트를 만들 수 없으므로 비로그인으로 본다
    return false
  }
}

interface OpenNoticeViewProps {
  notice: RecruitmentNotice
}

export function OpenNoticeView({ notice }: OpenNoticeViewProps) {
  const navigate = useNavigate()
  const { pathname, searchStr } = useLocation({
    select: (location) => ({
      pathname: location.pathname,
      searchStr: location.searchStr,
    }),
  })
  const toast = useToast()
  const [isCheckingApply, setIsCheckingApply] = useState(false)
  const [isAlreadyAppliedDialogOpen, setIsAlreadyAppliedDialogOpen] =
    useState(false)

  const handleApply = async () => {
    if (isCheckingApply) return
    if (!readHasStoredSsoToken()) {
      void navigate({
        to: "/login",
        search: { redirect: `${pathname}${searchStr}` },
      })
      return
    }

    setIsCheckingApply(true)
    try {
      const status = await getApplyStatus(notice.noticeId)
      if (status === "already-applied") {
        setIsAlreadyAppliedDialogOpen(true)
        return
      }
      if (status === "closed") {
        toast.show({
          message: APPLY_CLOSED_TOAST_MESSAGE,
          color: "error",
          icon: <WarningIcon weight="fill" />,
        })
        return
      }
      void navigate({
        to: "/recruiting/notices/$noticeId/apply",
        params: { noticeId: notice.noticeId },
      })
    } catch {
      toast.show({
        message: APPLY_CHECK_FAILED_TOAST_MESSAGE,
        color: "error",
        icon: <WarningIcon weight="fill" />,
      })
    } finally {
      setIsCheckingApply(false)
    }
  }

  return (
    <>
      <div className="flex flex-col gap-(--umc-spacing-gap-16)">
        <NoticeDetailCard notice={notice} />
        {/* Figma 2188:169503 지원하기 버튼: 카드 아래 간격 16, 오른쪽 정렬, 우측 여백 12 */}
        <div className="flex justify-end pr-(--umc-spacing-padding-12)">
          {/* 디자인 시스템 Button size="md" 높이는 48px이라 시안 폭 200px만 className으로 지정한다 */}
          <Button
            className="w-[200px]"
            color="brand"
            isLoading={isCheckingApply}
            onClick={() => void handleApply()}
            size="md"
            variant="fill"
          >
            지원하기
          </Button>
        </div>
      </div>

      <Dialog
        cancelLabel="돌아가기"
        color="brand"
        confirmLabel="내 지원서 보기"
        description="내 지원서에서 지원 내역을 확인할 수 있어요."
        // Figma .primitive/Web/Status Graphic Success에 대응하는 채움 체크 아이콘
        icon={<CheckCircleIcon weight="fill" />}
        onConfirm={() => {
          // TODO: 내 지원서 화면 라우트가 생기면 내 지원서 페이지로 이동한다
        }}
        onOpenChange={setIsAlreadyAppliedDialogOpen}
        open={isAlreadyAppliedDialogOpen}
        title="이미 제출한 지원서가 있어요."
      />
    </>
  )
}
