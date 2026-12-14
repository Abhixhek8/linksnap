import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { config } from "./config";

// Prisma 7 talks to PostgreSQL through a driver adapter (the "pg" library).
const adapter = new PrismaPg({ connectionString: config.DATABASE_URL });

// One client per process. The adapter keeps a connection pool inside it.
export const prisma = new PrismaClient({ adapter });
