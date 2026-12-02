import { type Curriculum } from "../-components/curriculumTypes"

export type CurriculumPart = "pm" | "design" | "web" | "mobile"

export const CURRICULUM_PARTS: { value: CurriculumPart; label: string }[] = [
  { value: "pm", label: "PM" },
  { value: "design", label: "Design" },
  { value: "web", label: "Web PE" },
  { value: "mobile", label: "Mobile PE" },
]

const AUTO_LAYOUT_CURRICULUM: Curriculum = {
  id: "design-auto-layout",
  title: "오토레이아웃 익히기",
  workbooks: [
    {
      id: "design-auto-layout-1",
      title: "Hug, Fill, Fixed 개념 익히기",
      missions: [
        { id: "design-auto-layout-1-1", title: "Frame 개념 알기" },
        { id: "design-auto-layout-1-2", title: "활용 예시 및 주의사항 알기" },
        { id: "design-auto-layout-1-3", title: "원리 복습 및 단축키 알기" },
      ],
    },
    {
      id: "design-auto-layout-2",
      title: "간격과 정렬 다루기",
      missions: [
        { id: "design-auto-layout-2-1", title: "Gap과 Padding 구분하기" },
        { id: "design-auto-layout-2-2", title: "정렬 기준 바꿔 보기" },
      ],
    },
  ],
}

const COMPONENT_CURRICULUM: Curriculum = {
  id: "design-component",
  title: "컴포넌트 만들기",
  workbooks: [
    {
      id: "design-component-1",
      title: "Variant 설계하기",
      missions: [
        { id: "design-component-1-1", title: "속성 이름 정하기" },
        { id: "design-component-1-2", title: "상태별 Variant 만들기" },
        { id: "design-component-1-3", title: "인스턴스에서 속성 바꿔 보기" },
      ],
    },
  ],
}

export const SAMPLE_CURRICULUMS: Record<CurriculumPart, Curriculum[]> = {
  pm: [],
  design: [AUTO_LAYOUT_CURRICULUM, COMPONENT_CURRICULUM],
  web: [],
  mobile: [],
}
