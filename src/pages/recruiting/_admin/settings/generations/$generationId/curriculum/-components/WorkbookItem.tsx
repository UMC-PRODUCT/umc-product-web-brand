import { type Workbook } from "./curriculumTypes"

interface WorkbookItemProps {
  order: number
  workbook: Workbook
}

export function WorkbookItem({ order, workbook }: WorkbookItemProps) {
  return (
    <div className="flex flex-col gap-2 rounded-2xl py-5 pr-6 pl-5 hover:bg-teal-grey-50">
      <p className="flex gap-2 text-title-4-semibold">
        <span className="w-[100px] shrink-0 truncate text-teal-600">
          {`WorkBook ${order}`}
        </span>
        <span className="min-w-0 flex-1 truncate text-teal-grey-800">
          {workbook.title}
        </span>
      </p>
      <ul className="flex list-disc flex-col gap-1 pl-5 text-body-3-medium text-teal-grey-600 md:pl-[105px]">
        {workbook.missions.map((mission) => (
          <li key={mission.id}>
            <span className="block truncate">{mission.title}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
