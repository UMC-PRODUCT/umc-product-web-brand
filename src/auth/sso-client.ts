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

export function resolveSsoEnv(
  origin: string,
  runtime: SsoRuntimeEnv = {},
): AuthClientConfig {
  return resolveAuthConfig({
    clientIds: SSO_CLIENT_IDS,
    local: runtime,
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
