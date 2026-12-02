import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';
import env from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const hasCloudinary =
  env.cloudinary.cloudName &&
  env.cloudinary.apiKey &&
  env.cloudinary.apiSecret;

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

// Uploads image to Cloudinary if configured, otherwise saves locally in /uploads
export async function uploadProductImage(file) {
  if (!file) {
    return null;
  }

  if (hasCloudinary) {
    const base64Image = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;
    const targetFolder = env.cloudinary.folder;

    let result;
    try {
      // Dynamic Folder mode: saves image inside the exact Media Library folder
      result = await cloudinary.uploader.upload(base64Image, {
        asset_folder: targetFolder,
      });
    } catch (error) {
      // Fallback for legacy Fixed Folder mode accounts
      result = await cloudinary.uploader.upload(base64Image, {
        folder: targetFolder,
      });
    }

    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  }

  const uploadsDir = path.join(__dirname, '../../uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
  const fileName = `${Date.now()}-${cleanName}`;
  const filePath = path.join(uploadsDir, fileName);

  fs.writeFileSync(filePath, file.buffer);

  return {
    url: `/uploads/${fileName}`,
    publicId: fileName,
  };
}

export { cloudinary };
