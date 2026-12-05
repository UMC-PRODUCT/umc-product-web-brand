import { type BreadcrumbItem } from "@umc-product/react"
import { createContext, useContext } from "react"

// 사이드바 레이아웃이 정한 브레드크럼을 각 화면의 RecruitingPageHeader에 넘긴다.
// 브레드크럼 규칙은 레이아웃 한 곳에서 정하고, 화면은 제목·설명·버튼만 정한다
const AdminBreadcrumbsContext = createContext<BreadcrumbItem[] | undefined>(
  undefined,
)

export const AdminBreadcrumbsProvider = AdminBreadcrumbsContext.Provider

export function useAdminBreadcrumbs() {
  return useContext(AdminBreadcrumbsContext)
}
