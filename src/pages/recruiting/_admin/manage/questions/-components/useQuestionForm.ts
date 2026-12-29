import { useState } from "react"

import {
  type QuestionTemplate,
  type TemplateQuestion,
  type TemplateSection,
} from "@/api/questionTemplate.types"

import {
  createQuestion,
  findIncompleteQuestionId,
  type QuestionEditorRole,
} from "./questionForm"

const NO_SECTIONS: TemplateSection[] = []

export function useQuestionForm(
  template: QuestionTemplate | undefined,
  role: QuestionEditorRole,
) {
  const [editedSections, setEditedSections] = useState<
    TemplateSection[] | null
  >(null)
  const loadedSections = template?.sections ?? NO_SECTIONS
  const sections = editedSections ?? loadedSections

  const updateQuestions = (
    sectionId: string,
    update: (questions: TemplateQuestion[]) => TemplateQuestion[],
  ) => {
    setEditedSections((current) =>
      (current ?? loadedSections).map((section) =>
        section.sectionId === sectionId
          ? { ...section, questions: update(section.questions) }
          : section,
      ),
    )
  }

  return {
    role,
    sections,
    addQuestion: (sectionId: string): string => {
      const question = createQuestion(role)
      updateQuestions(sectionId, (questions) => [...questions, question])
      return question.questionId
    },
    changeQuestion: (sectionId: string, changed: TemplateQuestion) =>
      updateQuestions(sectionId, (questions) =>
        questions.map((question) =>
          question.questionId === changed.questionId ? changed : question,
        ),
      ),
    removeQuestion: (sectionId: string, questionId: string) =>
      updateQuestions(sectionId, (questions) =>
        questions.filter((question) => question.questionId !== questionId),
      ),
    reorderQuestions: (sectionId: string, reordered: TemplateQuestion[]) =>
      updateQuestions(sectionId, () => reordered),
    findIncompleteQuestionId: () => findIncompleteQuestionId(sections, role),
  }
}

export type QuestionForm = ReturnType<typeof useQuestionForm>
