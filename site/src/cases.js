import index from '../../skills/texere/references/openai.json' with { type: 'json' }

// Project the skill index at build time. Sampling notes stay in the skill.
export const references = index
  .map(({ id, title, url }) => ({
    id, title, url: url || 'https://www.youtube.com/watch?v=' + id,
  }))
  .sort((a, b) => a.title.localeCompare(b.title, 'en'))
