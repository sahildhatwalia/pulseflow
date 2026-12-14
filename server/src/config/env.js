import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: process.env.ENV_FILE || path.resolve(process.cwd(), '.env') });

const REQUIRED_ENV_VARS = ['JWT_SECRET', 'GROQ_API_KEY'];

export function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter((key) => {
    const val = process.env[key];
    return !val || val.trim() === '';
  });

  if (missing.length > 0) {
    console.error(
      `\n[PulseFlow Config Error] Missing required environment variable(s): ${missing.join(', ')}\n` +
      `Copy .env.example to .env and provide valid values before starting the server.\n`
    );
    process.exit(1);
  }
}

validateEnv();

export const config = {
  port: process.env.PORT ? parseInt(process.env.PORT, 10) : 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pulseflow',
  useMemoryDb: process.env.USE_MEMORY_DB === 'true',
  jwtSecret: process.env.JWT_SECRET,
  groqApiKey: process.env.GROQ_API_KEY,
};
