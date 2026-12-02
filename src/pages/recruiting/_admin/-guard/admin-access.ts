import { type MyInfo } from "@/api/member.types"
import { type Viewer } from "@/pages/recruiting/-permission/roles"
import {
  isRecruitingAdmin,
  toViewer,
} from "@/pages/recruiting/-permission/viewer"

export type AdminAccess =
  | { status: "signed-out" }
  | { status: "forbidden" }
  | { status: "allowed"; viewer: Viewer }

interface AdminAccessDeps {
  hasStoredToken: () => boolean
  loadMyInfo: () => Promise<MyInfo>
}

// 운영진 화면 진입 판단. 1) 저장된 토큰이 없으면 로그인 2) 내 정보로 리크루팅 역할 확인.
// 토큰이 만료됐으면 내 정보 요청에서 API 클라이언트가 갱신하고, 갱신도 실패하면 패키지가 로그인으로 보낸다
export async function checkAdminAccess({
  hasStoredToken,
  loadMyInfo,
}: AdminAccessDeps): Promise<AdminAccess> {
  if (!hasStoredToken()) return { status: "signed-out" }
  const viewer = toViewer(await loadMyInfo())
  return isRecruitingAdmin(viewer)
    ? { status: "allowed", viewer }
    : { status: "forbidden" }
}

// 역할이 없는 계정. 하위 화면의 beforeLoad와 데이터 요청이 돌지 않도록 beforeLoad에서 던진다
export class AdminForbiddenError extends Error {
  constructor() {
    super("리크루팅 운영진 역할이 없습니다.")
    this.name = "AdminForbiddenError"
  }
}
