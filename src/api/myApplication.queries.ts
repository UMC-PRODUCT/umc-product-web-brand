import { queryOptions } from "@tanstack/react-query"

import {
  getMyApplication,
  getMyApplications,
  getSubmittedAnswers,
} from "./myApplication.api"

export const myApplicationKeys = {
  all: ["my-application"] as const,
  list: () => [...myApplicationKeys.all, "list"] as const,
  detail: (applicationId: string) =>
    [...myApplicationKeys.all, "detail", applicationId] as const,
  answers: (applicationId: string) =>
    [...myApplicationKeys.all, "answers", applicationId] as const,
}

export const myApplicationsQuery = () =>
  queryOptions({
    queryKey: myApplicationKeys.list(),
    queryFn: getMyApplications,
  })

export const myApplicationQuery = (applicationId: string) =>
  queryOptions({
    queryKey: myApplicationKeys.detail(applicationId),
    queryFn: () => getMyApplication(applicationId),
  })

export const submittedAnswersQuery = (applicationId: string) =>
  queryOptions({
    queryKey: myApplicationKeys.answers(applicationId),
    queryFn: () => getSubmittedAnswers(applicationId),
  })
