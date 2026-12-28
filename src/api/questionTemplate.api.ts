import { createMockQuestionTemplate } from "./questionTemplate.mock"
import { type QuestionTemplate } from "./questionTemplate.types"

export const questionTemplateApi = {
  get: async (_gisuId: string): Promise<QuestionTemplate> =>
    createMockQuestionTemplate(),
}
