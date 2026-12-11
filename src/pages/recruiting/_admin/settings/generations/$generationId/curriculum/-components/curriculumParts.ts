export type CurriculumPart = "pm" | "design" | "web" | "mobile"

export const CURRICULUM_PARTS: { value: CurriculumPart; label: string }[] = [
  { value: "pm", label: "PM" },
  { value: "design", label: "Design" },
  { value: "web", label: "Web PE" },
  { value: "mobile", label: "Mobile PE" },
]
