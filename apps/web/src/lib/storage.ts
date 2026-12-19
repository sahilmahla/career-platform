import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { getServerEnv } from "./env";

/**
 * Vendor-portable object storage boundary.
 * Swap between local disk (dev) and any S3-compatible store (R2, MinIO, AWS S3, Backblaze B2)
 * without touching feature code.
 */
export interface StorageProvider {
  readonly backend: "local" | "s3";
  putObject(key: string, data: Buffer): Promise<void>;
  getObject(key: string): Promise<Buffer>;
  deleteObject(key: string): Promise<void>;
}

function safeResolveKey(baseDir: string, key: string): string {
  const normalized = key.replace(/^\/+/, "");
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, normalized);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error("Invalid storage key path traversal attempt");
  }
  return resolvedTarget;
}

export class LocalDiskStorage implements StorageProvider {
  readonly backend = "local" as const;

  constructor(private readonly baseDir: string) {}

  async putObject(key: string, data: Buffer): Promise<void> {
    const target = safeResolveKey(this.baseDir, key);
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data);
  }

  async getObject(key: string): Promise<Buffer> {
    const target = safeResolveKey(this.baseDir, key);
    return readFile(target);
  }

  async deleteObject(key: string): Promise<void> {
    const target = safeResolveKey(this.baseDir, key);
    await unlink(target);
  }
}

export function createStorageProvider(): StorageProvider {
  const env = getServerEnv();
  if (env.STORAGE_BACKEND === "s3") {
    throw new Error(
      "S3 storage adapter not wired yet — set STORAGE_BACKEND=local in dev or add S3 client in Day 2.",
    );
  }
  return new LocalDiskStorage(env.LOCAL_STORAGE_DIR);
}
