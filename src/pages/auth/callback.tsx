import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router"
import { useEffect, useState } from "react"

import { takeLoginReturnTo } from "@/auth/return-to"
import { getSsoClient } from "@/auth/sso-client"
import { AuthBusyPage, AuthErrorPage } from "@/components/auth/AuthStatusPage"

// 인증 서버에 redirect URI로 등록된 경로라 바꾸지 않는다
export const Route = createFileRoute("/auth/callback")({
  head: () => ({ meta: [{ title: "로그인 | UMC" }] }),
  component: CallbackPage,
})

function CallbackPage() {
  const router = useRouter()
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)
  // Strict Mode에서도 값이 유지되도록 첫 렌더링 초기화 함수에서 한 번만 꺼낸다
  const [redirect] = useState(() => takeLoginReturnTo())

  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        // Strict Mode에서 두 번 불려도 패키지가 같은 code를 한 번만 교환한다
        const result = await getSsoClient().handleCallback(window.location.href)
        // restarting이면 패키지가 로그인을 다시 시작해 곧 페이지가 이동한다
        if (!cancelled && result.status === "success") {
          // code가 남은 콜백 주소가 뒤로 가기 기록에 남지 않게 바꾼다
          router.history.replace(result.returnTo)
        }
      } catch {
        if (!cancelled) setFailed(true)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [router])

  if (failed) {
    return (
      <AuthErrorPage
        body="다시 시도해 주세요"
        onRetry={() =>
          navigate({
            to: "/login",
            search: redirect ? { redirect } : {},
            replace: true,
          })
        }
        title="로그인에 실패했어요"
      />
    )
  }

  return <AuthBusyPage label="로그인하는 중" />
}
