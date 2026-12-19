import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { LocalDiskStorage } from "./storage";

test("LocalDiskStorage roundtrips files and blocks path traversal", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "cp-storage-"));
  try {
    const store = new LocalDiskStorage(dir);
    await store.putObject("users/u1/resume.txt", Buffer.from("hello"));
    const loaded = await store.getObject("users/u1/resume.txt");
    assert.equal(loaded.toString("utf8"), "hello");
    await store.deleteObject("users/u1/resume.txt");

    await assert.rejects(() => store.putObject("../escape.txt", Buffer.from("bad")));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
