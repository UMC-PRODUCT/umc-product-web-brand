/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

// 로컬 개발에서만 쓰는 값. 배포 환경은 origin으로 정해지므로 넣지 않는다 (.env.example)
interface ImportMetaEnv {
  readonly VITE_AUTH_APP_URL?: string
  readonly VITE_SSO_LOGIN_MODE?: string
  readonly VITE_DEV_API_PROXY_TARGET?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
