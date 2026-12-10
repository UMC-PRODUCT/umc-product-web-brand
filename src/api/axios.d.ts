import "axios"

// api 클라이언트가 읽는 요청 옵션 (src/api/client.ts)
declare module "axios" {
  export interface AxiosRequestConfig {
    // 로그인이 필요 없는 공개 API. Authorization 헤더를 빼고, 401이어도 토큰을 갱신하지 않는다
    skipAuth?: boolean
    // 로그인하지 않아도 되는 화면에서 로그인 여부만 확인하는 요청. 401이면 토큰 갱신만 시도하고, 실패해도 로그인으로 보내지 않는다
    optionalAuth?: boolean
    // 401 뒤에 한 번 다시 보낸 요청. 두 번째 401은 그대로 실패시킨다
    _retry?: boolean
  }
}
