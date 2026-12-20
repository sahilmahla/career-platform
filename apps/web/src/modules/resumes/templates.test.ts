import assert from "node:assert/strict";
import { test } from "node:test";
import { RESUME_TEMPLATES, TEMPLATE_CATEGORY_LABELS, getTemplateById } from "./templates";

test("RESUME_TEMPLATES ships 56 unique templates across all 8 categories", () => {
  assert.equal(RESUME_TEMPLATES.length, 56);
  const ids = new Set(RESUME_TEMPLATES.map((t) => t.id));
  assert.equal(ids.size, 56);

  for (const cat of Object.keys(TEMPLATE_CATEGORY_LABELS)) {
    const count = RESUME_TEMPLATES.filter((t) => t.category === cat).length;
    assert.equal(count, 7, `expected 7 templates in ${cat}, got ${count}`);
  }

  assert.equal(getTemplateById("unknown-id").id, RESUME_TEMPLATES[0]?.id);
});
