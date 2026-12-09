import type { PublicReviewCase, ReviewCaseDifficulty } from '~/types/review-case'
import {
  getAllReviewCases,
  getReviewCaseById,
  getReviewCaseByNumericId,
  getReviewCaseCategories,
  getReviewCaseTags,
} from '~/utils/review-cases/loader'

export interface ReviewCaseFilterOptions {
  category?: string
  difficulty?: ReviewCaseDifficulty | ''
  tag?: string
  query?: string
}

export function useReviewCases() {
  const cases = getAllReviewCases()
  const categories = getReviewCaseCategories()
  const tags = getReviewCaseTags()

  const filterCases = (options: ReviewCaseFilterOptions = {}): PublicReviewCase[] => {
    const normalizedQuery = options.query?.trim().toLowerCase() ?? ''

    return cases.filter((reviewCase) => {
      if (options.category && reviewCase.meta.category !== options.category) {
        return false
      }
      if (options.difficulty && reviewCase.meta.difficulty !== options.difficulty) {
        return false
      }
      if (options.tag && !reviewCase.meta.tags.includes(options.tag)) {
        return false
      }
      if (normalizedQuery) {
        const haystack = [
          reviewCase.meta.title,
          reviewCase.meta.summary,
          reviewCase.meta.prTitle,
          reviewCase.meta.category,
          ...reviewCase.meta.tags,
        ].join(' ').toLowerCase()
        if (!haystack.includes(normalizedQuery)) {
          return false
        }
      }
      return true
    })
  }

  return {
    cases,
    categories,
    tags,
    getCaseById: getReviewCaseById,
    getCaseByNumericId: getReviewCaseByNumericId,
    filterCases,
  }
}
