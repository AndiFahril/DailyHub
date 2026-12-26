if (!process.env.npm_config_user_agent?.startsWith('pnpm/'))
  throw Error('Gunakan pnpm install di akar DailyHub.')
