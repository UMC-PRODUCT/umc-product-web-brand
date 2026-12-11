import { hasStoredSsoTokenSafely } from "@/auth/sso-client"

import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import { getErrorStatus } from "./errors"
import { type MyInfo } from "./member.types"
import { type ApiResponse } from "./response"

export const memberApi = {
  // 역할과 소속은 서버가 판단한 값만 쓴다. 권한 판단에 쓰이므로 mock을 두지 않는다
  getMe: async (): Promise<MyInfo> => {
    const { data } = await api.get<ApiResponse<MyInfo>>(ENDPOINTS.member.me)
    return data.result
  },

  // 로그인하지 않아도 되는 화면에서 로그인 여부만 확인한다.
  // 토큰이 없거나 만료(401)되어 갱신할 수 없으면 로그인으로 보내지 않고 null을 돌려준다
  getMeIfSignedIn: async (): Promise<MyInfo | null> => {
    if (!hasStoredSsoTokenSafely()) return null
    try {
      const { data } = await api.get<ApiResponse<MyInfo>>(ENDPOINTS.member.me, {
        optionalAuth: true,
      })
      return data.result
    } catch (error) {
      if (getErrorStatus(error) === 401) return null
      throw error
    }
  },
}
