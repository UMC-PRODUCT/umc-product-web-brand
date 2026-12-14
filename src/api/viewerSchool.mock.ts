import { renameChapterSchoolId } from "./chapter.api"
import { type MyInfo } from "./member.types"
import { adoptViewerSchool } from "./school.mock"

// 지부 API가 mock인 동안, 로그인한 운영진의 소속 학교를 학교·지부 mock 목록에 넣는다.
// 본인 학교 편집 권한(canEditSchool)은 서버 학교 ID로 판단하므로 mock 목록에도 그 ID가 있어야 한다.
// 학교 API는 VITE_API_MOCK=true일 때만 이 목록을 쓴다. 지부 API가 나오면 이 파일과 호출부를 지운다
export function syncViewerSchoolsIntoMock(info: MyInfo): void {
  const schools = new Map<string, string | null>()
  if (info.schoolId) schools.set(info.schoolId, info.schoolName)
  for (const role of info.challengerRoles) {
    if (role.organizationType !== "SCHOOL" || schools.has(role.organizationId))
      continue
    schools.set(role.organizationId, null)
  }

  for (const [schoolId, schoolName] of schools) {
    const replacedId = adoptViewerSchool({ schoolId, schoolName })
    if (replacedId) renameChapterSchoolId(replacedId, schoolId)
  }
}
