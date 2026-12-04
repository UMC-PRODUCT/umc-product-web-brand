/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

// 로컬 개발에서만 쓰는 값. 배포 환경은 origin으로 정해지므로 넣지 않는다 (.env.example)
interface ImportMetaEnv {
  readonly VITE_AUTH_APP_URL?: string
  readonly VITE_SSO_LOGIN_MODE?: string
  readonly VITE_DEV_API_PROXY_TARGET?: string
  // "true"면 화면 -api/의 API 함수가 mock 응답을 돌려준다
  readonly VITE_API_MOCK?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
