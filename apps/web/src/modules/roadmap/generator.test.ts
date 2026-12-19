import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLearningRoadmap } from "./generator";

test("buildLearningRoadmap assigns beginner, intermediate, advanced levels and free resources", () => {
  const items = buildLearningRoadmap("Backend Engineer", [
    "Go",
    "PostgreSQL",
    "Docker",
    "Redis",
    "System Design",
    "Kubernetes",
  ]);
  assert.equal(items.length, 6);
  assert.equal(items.some((i) => i.level === "beginner"), true);
  assert.equal(items.some((i) => i.level === "intermediate"), true);
  assert.equal(items.some((i) => i.level === "advanced"), true);
  assert.equal(items.every((i) => i.resources.length > 0 && i.resources[0]?.cost === "Free"), true);
});
