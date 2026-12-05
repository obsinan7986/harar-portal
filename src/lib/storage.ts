import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { MAX_IMAGE_BYTES, MAX_IMAGES_PER_ATTRACTION } from "./validation";

export { MAX_IMAGE_BYTES, MAX_IMAGES_PER_ATTRACTION };

export type AllowedImageFormat = "jpg" | "png" | "webp";

export type StorageDriver = {
  save(buffer: Buffer, extension: AllowedImageFormat): Promise<{
    key: string;
    url: string;
  }>;
  delete(urlOrKey: string): Promise<void>;
  getUrl(key: string): string;
};

/**
 * Checks the actual file header bytes (magic numbers), not just the filename extension.
 */
export function detectImageType(buffer: Buffer): AllowedImageFormat | null {
  if (buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "jpg";
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return "png";
  }

  // WebP: "RIFF" .... "WEBP"
  const riff = buffer.subarray(0, 4).toString("ascii");
  const webp = buffer.subarray(8, 12).toString("ascii");
  if (riff === "RIFF" && webp === "WEBP") {
    return "webp";
  }

  return null;
}

const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

/**
 * Local disk storage driver for development (saves under public/uploads).
 * NOTE: Local disk storage does not persist on most free hosting platforms;
 * replace with a cloud storage driver (e.g. S3/R2/UploadThing/Cloudinary) before deployment.
 */
class LocalDiskStorage implements StorageDriver {
  getUrl(key: string): string {
    return `/uploads/${path.basename(key)}`;
  }

  async save(buffer: Buffer, extension: AllowedImageFormat) {
    await mkdir(UPLOADS_DIR, { recursive: true });
    const key = `${randomUUID()}.${extension}`;
    const filePath = path.join(UPLOADS_DIR, key);
    await writeFile(filePath, buffer);
    return {
      key,
      url: this.getUrl(key),
    };
  }

  async delete(urlOrKey: string): Promise<void> {
    if (!urlOrKey.startsWith("/uploads/") && urlOrKey.includes("/")) {
      return;
    }
    const safeName = path.basename(urlOrKey);
    if (!safeName) {
      return;
    }
    const filePath = path.join(UPLOADS_DIR, safeName);
    try {
      await unlink(filePath);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException)?.code;
      if (code !== "ENOENT") {
        throw error;
      }
    }
  }
}

export const storage: StorageDriver = new LocalDiskStorage();
