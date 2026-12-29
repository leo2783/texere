import openai from './openai.json' with { type: 'json' }
import anthropic from './anthropic.json' with { type: 'json' }

export const cases = [...openai, ...anthropic]
