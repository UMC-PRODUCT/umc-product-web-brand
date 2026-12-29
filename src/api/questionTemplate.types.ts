import { type ApplyQuestionType } from "./application.types"
import { type ChallengerTrack } from "./applicationForm.types"

export type QuestionAuthor = "DEFAULT" | "CENTRAL" | "SCHOOL"

export interface TemplateOption {
  optionId: string
  content: string
}

export interface TemplateQuestion {
  questionId: string
  title: string
  description: string
  type: ApplyQuestionType
  required: boolean
  author: QuestionAuthor
  options: TemplateOption[]
  maxLength?: number
  hasTrackOptions?: boolean
}

interface TemplateSectionBase {
  sectionId: string
  questions: TemplateQuestion[]
}

export interface CommonTemplateSection extends TemplateSectionBase {
  type: "COMMON"
  title: string
}

export interface TrackTemplateSection extends TemplateSectionBase {
  type: "TRACK"
  track: ChallengerTrack
}

export type TemplateSection = CommonTemplateSection | TrackTemplateSection

export interface QuestionTemplate {
  registered: boolean
  updatedAt: string | null
  sections: TemplateSection[]
}
