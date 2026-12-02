import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const serverRoot = path.resolve(__dirname, '../..');

const isProd =
  process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
const nodeEnv = isProd ? 'production' : 'development';

const envFileName = isProd ? '.env.production' : '.env.development';
const envPath = path.join(serverRoot, envFileName);

if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

const rawClientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const clientUrls = rawClientUrl
  .split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const env = {
  nodeEnv,
  isProd,
  envFile: envFileName,
  port: process.env.PORT || 5000,
  mongoUri:
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    'mongodb://127.0.0.1:27017/erms',
  jwtSecret: process.env.JWT_SECRET || 'erms_local_dev_secret_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: clientUrls[0] || 'http://localhost:5173',
  clientUrls,
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder:
      process.env.CLOUDINARY_FOLDER ||
      'Founder Vineet/ERMS (Ear Ring Management System)',
  },
};

export default env;
