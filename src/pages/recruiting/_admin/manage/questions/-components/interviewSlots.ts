const FIRST_SLOT_HOUR = 9
const LAST_SLOT_END_HOUR = 20
const SLOT_MS = 30 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

function toKstTime(date: string, hour: number): number {
  return Date.parse(`${date}T${String(hour).padStart(2, "0")}:00:00+09:00`)
}

export function createInterviewSlots(
  startDate: string,
  endDate: string,
): string[] {
  const slotsPerDay =
    ((LAST_SLOT_END_HOUR - FIRST_SLOT_HOUR) * 60 * 60 * 1000) / SLOT_MS
  const slots: string[] = []
  const lastDay = toKstTime(endDate, FIRST_SLOT_HOUR)
  for (
    let day = toKstTime(startDate, FIRST_SLOT_HOUR);
    day <= lastDay;
    day += DAY_MS
  ) {
    for (let index = 0; index < slotsPerDay; index += 1) {
      slots.push(new Date(day + index * SLOT_MS).toISOString())
    }
  }
  return slots
}
