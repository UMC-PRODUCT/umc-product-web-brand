import {
  type ActivityPartCurriculumItemRequest,
  type ActivityPartCurriculumItemResponse,
} from "@/api/curriculum.types"

import { type Curriculum } from "../-components/curriculumTypes"

export function toCurriculums(
  items: readonly ActivityPartCurriculumItemResponse[],
): Curriculum[] {
  return items.map((item) => ({
    id: item.curriculumId,
    serverId: item.curriculumId,
    title: item.title,
    workbooks: item.workbooks.map((workbook) => ({
      id: workbook.workbookId,
      serverId: workbook.workbookId,
      title: workbook.title,
      missions: workbook.missions.map((mission) => ({
        id: mission.missionId,
        serverId: mission.missionId,
        title: mission.title,
      })),
    })),
  }))
}

export function toCurriculumRequests(
  curriculums: readonly Curriculum[],
): ActivityPartCurriculumItemRequest[] {
  return curriculums.map((curriculum) => ({
    curriculumId: curriculum.serverId,
    title: curriculum.title,
    workbooks: curriculum.workbooks.map((workbook) => ({
      workbookId: workbook.serverId,
      title: workbook.title,
      missions: workbook.missions.map((mission) => ({
        missionId: mission.serverId,
        title: mission.title,
      })),
    })),
  }))
}

function collectServerIds(
  sent: readonly Curriculum[],
  saved: readonly ActivityPartCurriculumItemResponse[],
) {
  const serverIds = new Map<string, string>()
  sent.forEach((curriculum, curriculumIndex) => {
    const savedCurriculum = saved[curriculumIndex]
    if (!savedCurriculum) return
    serverIds.set(curriculum.id, savedCurriculum.curriculumId)
    curriculum.workbooks.forEach((workbook, workbookIndex) => {
      const savedWorkbook = savedCurriculum.workbooks[workbookIndex]
      if (!savedWorkbook) return
      serverIds.set(workbook.id, savedWorkbook.workbookId)
      workbook.missions.forEach((mission, missionIndex) => {
        const savedMission = savedWorkbook.missions[missionIndex]
        if (savedMission) serverIds.set(mission.id, savedMission.missionId)
      })
    })
  })
  return serverIds
}

function withServerId<T extends { id: string; serverId: string | null }>(
  item: T,
  serverIds: ReadonlyMap<string, string>,
): T {
  const serverId = serverIds.get(item.id)
  return serverId === undefined || serverId === item.serverId
    ? item
    : { ...item, serverId }
}

export function assignServerIds(
  current: readonly Curriculum[],
  sent: readonly Curriculum[],
  saved: readonly ActivityPartCurriculumItemResponse[],
): Curriculum[] {
  const serverIds = collectServerIds(sent, saved)
  return current.map((curriculum) =>
    withServerId(
      {
        ...curriculum,
        workbooks: curriculum.workbooks.map((workbook) =>
          withServerId(
            {
              ...workbook,
              missions: workbook.missions.map((mission) =>
                withServerId(mission, serverIds),
              ),
            },
            serverIds,
          ),
        ),
      },
      serverIds,
    ),
  )
}
