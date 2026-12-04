import { ApiError, UnregisteredOriginError } from "@umc-product/auth-client"

import { getErrorStatus } from "@/api/errors"

import { AdminForbiddenError } from "./admin-access"

export type AdminAccessErrorKind =
  | "forbidden"
  | "unregistered-origin"
  | "redirecting-to-login"
  | "session-rejected"
  | "unknown"

// 운영진 화면 진입 가드가 던진 오류를 화면 종류로 나눈다 (_admin/route.tsx의 errorComponent)
export function getAdminAccessErrorKind(error: unknown): AdminAccessErrorKind {
  if (error instanceof AdminForbiddenError) return "forbidden"
  if (error instanceof UnregisteredOriginError) return "unregistered-origin"
  // 패키지의 401 ApiError는 토큰 갱신이 실패해 recoverFromUnauthorized가
  // startLogin()(location.replace)을 부른 뒤에만 나온다. 페이지가 곧 바뀐다
  if (error instanceof ApiError && error.status === 401) {
    return "redirecting-to-login"
  }
  // 갱신은 됐는데 다시 보낸 요청도 401인 경우. 페이지가 이동하지 않으므로 다시 시도할 수 있게 한다
  if (getErrorStatus(error) === 401) return "session-rejected"
  return "unknown"
}
