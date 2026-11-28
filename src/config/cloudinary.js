import crypto from 'crypto';

export function cloudinaryConfigured() {
  return Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);
}

// Cloudinary's upload signature is SHA-1 over sorted upload parameters
// followed by the API secret. The API secret never leaves this backend.
export function signCloudinaryUpload(params) {
  const canonical = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto
    .createHash('sha1')
    .update(canonical + process.env.CLOUDINARY_API_SECRET)
    .digest('hex');
}
