import { createFileRoute } from "@tanstack/react-router"
import { UnregisteredOriginError } from "@umc-product/auth-client"
import { useEffect, useRef, useState } from "react"

import { getSsoClient } from "@/auth/sso-client"
import { AuthBusyPage, AuthErrorPage } from "@/components/auth/AuthStatusPage"

// 임시 라우트: 운영진 헤더의 프로필 메뉴에서도 로그아웃할 수 있지만, 리크루팅 역할이 없는 계정은
// 진입 가드의 안내 화면에 막혀 헤더를 볼 수 없다. 그 계정이 다른 계정으로 바꿀 수 있도록
// 안내 화면에 로그아웃 수단이 생길 때까지 남겨 둔다
export const Route = createFileRoute("/logout")({
  head: () => ({ meta: [{ title: "로그아웃 | UMC" }] }),
  component: LogoutPage,
})

type Phase = "pending" | "error" | "unregistered"

function LogoutPage() {
  const [phase, setPhase] = useState<Phase>("pending")
  const [attempt, setAttempt] = useState(0)
  // Strict Mode에서 effect가 두 번 돌아도 로그아웃 요청은 한 번만 보낸다
  const startedAttempt = useRef(-1)

  useEffect(() => {
    if (startedAttempt.current === attempt) return
    startedAttempt.current = attempt

    void (async () => {
      try {
        // global: 토큰과 서버 SSO 세션(쿠키)까지 끊는다. 세션이 남으면 /login이 폼 없이 다시 로그인한다.
        // 끝나면 패키지가 returnTo로 이동한다 (auth-app 모드는 인증 앱 /logout을 거친다)
        await getSsoClient().logout({
          global: true,
          returnTo: `${window.location.origin}/login`,
        })
      } catch (error) {
        setPhase(
          error instanceof UnregisteredOriginError ? "unregistered" : "error",
        )
      }
    })()
  }, [attempt])

  if (phase === "unregistered") {
    return <AuthErrorPage title="이 주소에서는 로그인할 수 없어요" />
  }
  if (phase === "error") {
    return (
      <AuthErrorPage
        onRetry={() => {
          setPhase("pending")
          setAttempt((value) => value + 1)
        }}
        title="로그아웃하지 못했어요"
      />
    )
  }
  return <AuthBusyPage label="로그아웃하고 있어요" />
}
