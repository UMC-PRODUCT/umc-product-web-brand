export interface Mission {
  id: string
  serverId: string | null
  title: string
}

export interface Workbook {
  id: string
  serverId: string | null
  title: string
  missions: readonly Mission[]
}

export interface Curriculum {
  id: string
  serverId: string | null
  title: string
  workbooks: readonly Workbook[]
}

export function countMissions(curriculum: Curriculum) {
  return curriculum.workbooks.reduce(
    (total, workbook) => total + workbook.missions.length,
    0,
  )
}

function isBlank(title: string) {
  return title.trim() === ""
}

export function hasBlankWorkbook(workbook: Workbook) {
  return (
    isBlank(workbook.title) ||
    workbook.missions.some((mission) => isBlank(mission.title))
  )
}

export function hasBlankTitle(curriculum: Curriculum) {
  return (
    isBlank(curriculum.title) || curriculum.workbooks.some(hasBlankWorkbook)
  )
}
