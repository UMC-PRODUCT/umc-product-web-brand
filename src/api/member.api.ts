import { api } from "./client"
import { ENDPOINTS } from "./endpoints"
import { type MyInfo } from "./member.types"
import { type ApiResponse } from "./response"

export const memberApi = {
  // 역할과 소속은 서버가 판단한 값만 쓴다. 권한 판단에 쓰이므로 mock을 두지 않는다
  getMe: async (): Promise<MyInfo> => {
    const { data } = await api.get<ApiResponse<MyInfo>>(ENDPOINTS.member.me)
    return data.result
  },
}
