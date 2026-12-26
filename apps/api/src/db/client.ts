import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaLibSql } from '@prisma/adapter-libsql'
import { PrismaClient as Postgres, type Prisma } from '../generated/postgresql/client'
import { PrismaClient as SQLite } from '../generated/sqlite/client'
export type Database = Postgres
export type Tx = Prisma.TransactionClient
export function connect(url: string): Database {
  if (url.startsWith('file:'))
    return new SQLite({ adapter: new PrismaLibSql({ url }) }) as unknown as Database
  return new Postgres({ adapter: new PrismaPg({ connectionString: url, max: 10 }) })
}
