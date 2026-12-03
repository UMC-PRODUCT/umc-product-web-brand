export interface Mission {
  id: string
  title: string
}

export interface Workbook {
  id: string
  title: string
  missions: readonly Mission[]
}

export interface Curriculum {
  id: string
  title: string
  workbooks: readonly Workbook[]
}

export function countMissions(curriculum: Curriculum) {
  return curriculum.workbooks.reduce(
    (total, workbook) => total + workbook.missions.length,
    0,
  )
}
