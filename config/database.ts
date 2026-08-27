export const databaseConfig = {
  type: 'sqlite',
  path: process.env.DATABASE_PATH || './data/accounting_system.db',
};

export const jwtConfig = {
  secret: process.env.JWT_SECRET || 'your-secret-key-change-this-in-production-use-strong-random-string',
  expiresIn: '24h',
};

export const appConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME || 'نظام الإدارة والمحاسبة',
  currency: process.env.NEXT_PUBLIC_APP_CURRENCY || 'ج.م',
};