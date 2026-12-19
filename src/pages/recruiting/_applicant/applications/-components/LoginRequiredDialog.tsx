import { useNavigate, useRouter } from "@tanstack/react-router"
import { Dialog } from "@umc-product/react"
import { useRef } from "react"

// Figma 2599:149819 로그인하지 않고 내 지원서에 들어왔을 때.
// 시안 주석: 닫기는 이전 화면으로. 주소로 바로 들어와 이전 화면이 없으면 시안의 배경인 진행 중인 공고로 보낸다
export function LoginRequiredDialog() {
  const navigate = useNavigate()
  const router = useRouter()
  // "로그인하기"를 눌러도 모달이 닫히며 onOpenChange가 불려, 이전 화면으로 보내지 않게 구분한다
  const isLoggingInRef = useRef(false)

  return (
    <Dialog
      cancelLabel="닫기"
      confirmLabel="로그인하기"
      description="로그인 후 모집 공고의 상세 내용을 확인할 수 있어요."
      onConfirm={() => {
        isLoggingInRef.current = true
        void navigate({
          to: "/login",
          search: { redirect: "/recruiting/applications" },
        })
      }}
      onOpenChange={(open) => {
        if (open || isLoggingInRef.current) return
        if (router.history.canGoBack()) {
          router.history.back()
          return
        }
        void navigate({ to: "/recruiting/notices/open", replace: true })
      }}
      open
      title="로그인이 필요한 서비스예요."
    />
  )
}
