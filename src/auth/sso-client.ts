import {
  type AuthClient,
  type AuthClientConfig,
  createAuthClient,
  resolveAuthConfig,
  type SsoStage,
} from "@umc-product/auth-client"

// 이 앱이 SSO를 쓸 수 있는 origin. 서버 app.sso.clients의 redirect URI와 맞춘다
const SSO_ORIGINS: Record<string, SsoStage> = {
  "http://localhost:5173": "local",
  "https://dev.university.neordinary.com": "dev",
  "https://university.neordinary.com": "prod",
}

// 인증 서버에 등록된 client_id. 로컬은 모든 서비스가 local을 함께 쓴다
const SSO_CLIENT_IDS: Record<SsoStage, string> = {
  local: "local",
  dev: "website",
  prod: "website",
}

export interface SsoRuntimeEnv {
  // localhost에서만 쓴다. 배포 환경은 origin으로 정해진다
  authAppUrl?: string
  loginMode?: string
}

// 로컬 기본 로그인 방식. 패키지 기본값은 auth-app이지만, 이 레포는 인증 앱을
// 함께 띄우지 않으므로 인증 앱 없이 로그인하는 direct를 기본으로 둔다.
// 배포 stage에서는 패키지가 이 값을 무시하고 항상 auth-app을 쓴다
const DEFAULT_LOCAL_LOGIN_MODE = "direct"

export function resolveSsoEnv(
  origin: string,
  runtime: SsoRuntimeEnv = {},
): AuthClientConfig {
  return resolveAuthConfig({
    clientIds: SSO_CLIENT_IDS,
    local: {
      authAppUrl: runtime.authAppUrl,
      // 빈 문자열(VITE_SSO_LOGIN_MODE=)도 값이 없는 것으로 본다
      loginMode: runtime.loginMode?.trim() || DEFAULT_LOCAL_LOGIN_MODE,
    },
    origin,
    origins: SSO_ORIGINS,
  })
}

function readSsoRuntimeEnv(): SsoRuntimeEnv {
  return {
    authAppUrl: import.meta.env.VITE_AUTH_APP_URL,
    loginMode: import.meta.env.VITE_SSO_LOGIN_MODE,
  }
}

let client: AuthClient | null = null

// 처음 호출할 때 만든다. 모듈을 불러올 때 만들면 등록되지 않은 origin에서
// import만으로 앱 전체가 깨진다
export function getSsoClient(): AuthClient {
  if (!client) {
    client = createAuthClient(
      resolveSsoEnv(window.location.origin, readSsoRuntimeEnv()),
      { onUnauthenticated: "login" },
    )
  }
  return client
}

// 저장된 토큰이 있는지만 본다. 토큰이 유효한지는 인증이 필요한 API 응답으로 확인한다.
// 새로고침하면 액세스 토큰(메모리)은 사라지므로 리프레시 토큰도 함께 본다
export function hasStoredSsoToken(): boolean {
  const sso = getSsoClient()
  return sso.getAccessToken() !== null || sso.getRefreshToken() !== null
}

// 등록되지 않은 origin에서는 비로그인으로 본다
export function hasStoredSsoTokenSafely(): boolean {
  try {
    return hasStoredSsoToken()
  } catch {
    return false
  }
}

type RestorableAuthClient = Pick<
  AuthClient,
  "getAccessToken" | "getRefreshToken" | "renewAccessToken" | "clearSession"
>

// 새로고침 직후 메모리 access token이 없고 refresh token만 있으면 화면을 그리기 전에 갱신한다.
// 실패하면 세션을 지우고 비로그인으로 둔다(로그인 화면으로 보내지 않음). 등록되지 않은 origin 등 예외도 비로그인으로 본다
export async function restoreSsoSession(
  loadClient: () => RestorableAuthClient = getSsoClient,
): Promise<void> {
  let sso: RestorableAuthClient
  try {
    sso = loadClient()
  } catch {
    return
  }

  try {
    if (sso.getAccessToken() !== null || sso.getRefreshToken() === null) {
      return
    }
    await sso.renewAccessToken()
  } catch {
    try {
      sso.clearSession()
    } catch {
      // 세션 정리 실패도 비로그인으로 진행할 수 있게 삼킨다
    }
  }
}
