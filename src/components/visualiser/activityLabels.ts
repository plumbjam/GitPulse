import type { GitPulseContributionDataSource } from '@/domain/gitpulse.types'

export function hasEstimatedActivity(source?: GitPulseContributionDataSource) {
  return source === 'approximate' || source === 'mixed'
}

export function formatActivityCount(count: number, source?: GitPulseContributionDataSource) {
  const unit = hasEstimatedActivity(source) ? 'activity point' : 'contribution'
  return `${count.toLocaleString('en-GB')} ${unit}${count === 1 ? '' : 's'}`
}
