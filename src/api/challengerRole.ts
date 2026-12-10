import { type MyInfo, type OrganizationType } from "./member.types"

const WIDEST_ORGANIZATION_FIRST: readonly OrganizationType[] = [
  "CENTRAL",
  "CHAPTER",
  "SCHOOL",
]

export function selectChallengerRoleId(
  info: MyInfo,
  gisuId: string,
): string | null {
  if (info.isSuperAdmin) return null
  const rolesInGisu = info.challengerRoles.filter(
    (role) => role.gisuId === gisuId,
  )
  for (const organizationType of WIDEST_ORGANIZATION_FIRST) {
    const role = rolesInGisu.find(
      (item) => item.organizationType === organizationType,
    )
    if (role) return role.id
  }
  return null
}
