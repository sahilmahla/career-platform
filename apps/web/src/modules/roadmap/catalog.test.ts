import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_ROADMAP_STATE,
  ROLE_ROADMAPS,
  computeRoadmapStats,
  computeStudyStreak,
  exportRoadmapMarkdown,
  getRoleRoadmap,
  matchGapSkillsToRoadmap,
} from "./catalog";

test("ROLE_ROADMAPS contains 10 distinct tracks with >= 10 topics each and valid HTTPS resources", () => {
  assert.equal(ROLE_ROADMAPS.length, 10);
  const slugs = new Set<string>();
  const phaseIds = new Set<string>();
  const topicIds = new Set<string>();

  for (const role of ROLE_ROADMAPS) {
    assert.ok(!slugs.has(role.slug), `duplicate role slug: ${role.slug}`);
    slugs.add(role.slug);
    assert.ok(role.phases.length >= 3, `${role.slug} needs >= 3 phases`);
    const roleTopicCount = role.phases.reduce((acc, p) => acc + p.topics.length, 0);
    assert.ok(roleTopicCount >= 10, `${role.slug} needs >= 10 topics, got ${roleTopicCount}`);

    for (const phase of role.phases) {
      assert.ok(!phaseIds.has(phase.id), `duplicate phase id: ${phase.id}`);
      phaseIds.add(phase.id);
      assert.ok(phase.topics.length >= 1, `${phase.id} needs topics`);
      assert.ok(phase.milestoneProject.deliverables.length >= 2, `${phase.id} needs project deliverables`);

      for (const topic of phase.topics) {
        assert.ok(!topicIds.has(topic.id), `duplicate topic id: ${topic.id}`);
        topicIds.add(topic.id);
        assert.ok(topic.subtopics.length >= 3, `${topic.id} needs subtopics`);
        assert.ok(topic.resources.length >= 1, `${topic.id} needs resources`);
        for (const res of topic.resources) {
          assert.match(res.url, /^https:\/\//, `resource URL must be HTTPS: ${res.url}`);
        }
      }
    }
  }
});

test("computeRoadmapStats weights mastered, practiced, learning, and skipped accurately", () => {
  const role = getRoleRoadmap("backend-engineer");
  const t0 = role.phases[0]!.topics[0]!;
  const t1 = role.phases[0]!.topics[1]!;
  const t2 = role.phases[0]!.topics[2]!;
  const t3 = role.phases[0]!.topics[3]!;

  const stats = computeRoadmapStats(
    role,
    {
      ...DEFAULT_ROADMAP_STATE,
      weeklyHours: 10,
      topics: {
        [t0.id]: { status: "mastered", subtopicsDone: t0.subtopics, note: "", proofUrl: "", updatedAt: "" },
        [t1.id]: { status: "practiced", subtopicsDone: [], note: "", proofUrl: "", updatedAt: "" },
        [t2.id]: { status: "learning", subtopicsDone: [], note: "", proofUrl: "", updatedAt: "" },
        [t3.id]: { status: "skipped", subtopicsDone: [], note: "", proofUrl: "", updatedAt: "" },
      },
      projectsDone: { [role.phases[0]!.id]: true },
    },
    new Date("2026-12-20T00:00:00Z")
  );

  assert.equal(stats.counts.mastered, 1);
  assert.equal(stats.counts.practiced, 1);
  assert.equal(stats.counts.learning, 1);
  assert.equal(stats.counts.skipped, 1);
  assert.equal(stats.activeTopics, stats.totalTopics - 1);
  assert.equal(stats.projectsDone, 1);
  assert.ok(stats.completionPct > 0 && stats.completionPct < 100);
  assert.ok(stats.remainingHours < stats.totalHours);
});

test("matchGapSkillsToRoadmap flags matching topics and ignores unrelated ones", () => {
  const ai = getRoleRoadmap("ai-engineer");
  const hits = matchGapSkillsToRoadmap(ai, ["pgvector", "prompt injection", "kubernetes"]);
  assert.ok(hits["ai-hybrid-search"]?.includes("pgvector"));
  assert.ok(hits["ai-security-guardrails"]?.includes("prompt injection"));
  assert.equal(hits["ai-python-async"], undefined);
});

test("computeStudyStreak counts consecutive active days and total hours", () => {
  const streak = computeStudyStreak(
    [
      { id: "1", date: "2026-12-20", roleSlug: "backend-engineer", topicTitle: "HTTP", hours: 1.5, note: "" },
      { id: "2", date: "2026-12-19", roleSlug: "backend-engineer", topicTitle: "Linux", hours: 2, note: "" },
      { id: "3", date: "2026-12-17", roleSlug: "backend-engineer", topicTitle: "Go", hours: 1, note: "" },
    ],
    "2026-12-20"
  );
  assert.equal(streak.totalHours, 4.5);
  assert.equal(streak.activeDays, 3);
  assert.equal(streak.currentStreak, 2);
});

test("exportRoadmapMarkdown outputs structured role curriculum and progress", () => {
  const role = getRoleRoadmap("platform-engineer");
  const md = exportRoadmapMarkdown(role, DEFAULT_ROADMAP_STATE);
  assert.ok(md.includes("# Platform / DevOps Engineer — Learning Roadmap"));
  assert.ok(md.includes("## Phase 1:"));
  assert.ok(md.includes("https://opentofu.org/docs/"));
});
