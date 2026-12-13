import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const MEDIA_ROOT = path.resolve(__dirname, '../../media');

export function saveBase64FaceImage(base64DataUrl, username) {
  if (!base64DataUrl || !base64DataUrl.includes(';base64,')) {
    return { avatarUrl: '', photoUrl: '' };
  }
  try {
    const [header, b64] = base64DataUrl.split(';base64,');
    let ext = (header.split('/')[1] || 'jpg').toLowerCase();
    if (!['jpg', 'jpeg', 'png', 'webp'].includes(ext)) ext = 'jpg';
    const buf = Buffer.from(b64, 'base64');
    const safeUser = String(username || 'user').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `${safeUser}_${Date.now()}_face.${ext}`;

    const avatarsDir = path.join(MEDIA_ROOT, 'avatars');
    const photosDir = path.join(MEDIA_ROOT, 'employee_photos');
    fs.mkdirSync(avatarsDir, { recursive: true });
    fs.mkdirSync(photosDir, { recursive: true });

    fs.writeFileSync(path.join(avatarsDir, filename), buf);
    fs.writeFileSync(path.join(photosDir, filename), buf);

    return {
      avatarUrl: `/media/avatars/${filename}`,
      photoUrl: `/media/employee_photos/${filename}`,
    };
  } catch {
    return { avatarUrl: '', photoUrl: '' };
  }
}
