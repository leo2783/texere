import { cases } from '../../skills/texere/references/catalog.mjs'

// Project the skill index at build time. Sampling notes stay in the skill.
export const references = cases
  .map(({ id, title, source, url }) => ({
    id, title, source, url: url || 'https://www.youtube.com/watch?v=' + id,
  }))
  .sort((a, b) => a.title.localeCompare(b.title, 'en'))
