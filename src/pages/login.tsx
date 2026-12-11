import { createFileRoute } from "@tanstack/react-router"
import { UnregisteredOriginError } from "@umc-product/auth-client"
import { lazy, Suspense, useEffect, useState } from "react"

import {
  DEFAULT_RETURN_TO,
  parseReturnTo,
  rememberLoginReturnTo,
  takeLoginReturnTo,
} from "@/auth/return-to"
import { getSsoClient } from "@/auth/sso-client"
import { AuthBusyPage, AuthErrorPage } from "@/components/auth/AuthStatusPage"

// direct 모드(로컬 전용) 개발 로그인 폼. 운영 번들에는 넣지 않는다
const DevLoginForm = import.meta.env.DEV
  ? lazy(() =>
      import("@/components/auth/DevLoginForm").then((module) => ({
        default: module.DevLoginForm,
      })),
    )
  : null

interface LoginSearch {
  redirect?: string
}

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "로그인 | UMC" }] }),
  validateSearch: (search: Record<string, unknown>): LoginSearch => {
    const redirect = parseReturnTo(search.redirect)
    return redirect ? { redirect } : {}
  },
  component: LoginPage,
})

type Phase =
  | { kind: "checking" }
  | { kind: "form" }
  | { kind: "error" }
  | { kind: "unregistered"; origin: string }

// 콜백 실패 후 다시 시도할 때 복귀 경로를 유지한다. redirect가 없으면 이전 시도의 남은 값을 지운다
function syncLoginReturnTo(redirect: string | undefined) {
  if (redirect) {
    rememberLoginReturnTo(redirect)
  } else {
    takeLoginReturnTo()
  }
}

function LoginPage() {
  const { redirect } = Route.useSearch()
  const returnTo = redirect ?? DEFAULT_RETURN_TO
  const [phase, setPhase] = useState<Phase>({ kind: "checking" })
  const [attempt, setAttempt] = useState(0)

  // biome-ignore lint/correctness/useExhaustiveDependencies: attempt는 다시 시도할 때 effect를 다시 돌리려고 넣는다
  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const client = getSsoClient()
        // 배포 환경은 항상 auth-app이다. 인증 앱으로 이동한다
        if (client.config.loginMode === "auth-app") {
          syncLoginReturnTo(redirect)
          await client.startLogin(returnTo)
          return
        }
        // direct: SSO 세션이 있으면 바로 이어서 로그인하고, 없으면 폼을 보여 준다
        const hasSession = await client.hasSsoSession()
        // 조회하는 동안 다른 화면으로 떠났으면 로그인으로 다시 보내지 않는다
        if (cancelled) return
        if (hasSession) {
          syncLoginReturnTo(redirect)
          await client.startLogin(returnTo)
          return
        }
        setPhase({ kind: "form" })
      } catch (error) {
        if (cancelled) return
        setPhase(
          error instanceof UnregisteredOriginError
            ? { kind: "unregistered", origin: error.origin }
            : { kind: "error" },
        )
      }
    })()

    return () => {
      cancelled = true
    }
  }, [redirect, returnTo, attempt])

  if (phase.kind === "unregistered") {
    return (
      <AuthErrorPage
        body={`접속한 주소: ${phase.origin}`}
        title="이 주소에서는 로그인할 수 없어요"
      />
    )
  }

  if (phase.kind === "error") {
    return (
      <AuthErrorPage
        onRetry={() => {
          setPhase({ kind: "checking" })
          setAttempt((count) => count + 1)
        }}
        title="로그인 상태를 확인하지 못했어요"
      />
    )
  }

  if (phase.kind === "form" && DevLoginForm) {
    return (
      <main className="flex min-h-dvh items-center justify-center px-6">
        <Suspense fallback={<AuthBusyPage label="로그인 화면을 불러오는 중" />}>
          <DevLoginForm
            onSubmit={({ email, password }) => {
              syncLoginReturnTo(redirect)
              return getSsoClient().devLogin(email, password, returnTo)
            }}
          />
        </Suspense>
      </main>
    )
  }

  return <AuthBusyPage label="로그인 화면으로 이동하는 중" />
}
