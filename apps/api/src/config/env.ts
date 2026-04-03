import 'dotenv/config';

import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CLIENT_ORIGIN: z.string().default('*'),
  JWT_SECRET: z.string().default('gramexpress-dev-secret'),
  MONGODB_URI: z.string().optional(),
  GOOGLE_MAPS_API_KEY: z.string().optional(),
  SEED_DEMO_DATA: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
});

export const env = envSchema.parse(process.env);
