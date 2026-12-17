import assert from "node:assert/strict";
import test from "node:test";
import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_CHAT_CHANNELS,
  INITIAL_CHAT_MESSAGES,
  INITIAL_TASKS,
  TEAM_MEMBERS,
} from "@/mock-data/oms-modules";
import {
  computeTaskDependencyLevels,
  getDueBucket,
  getEffectiveTaskStatus,
  PRIORITY_WEIGHT,
  wouldCreateDependencyCycle,
} from "@/services/tasks.service";

test("1. OMS Task & Communication seed datasets are populated cleanly", () => {
  assert.ok(TEAM_MEMBERS.length >= 6);
  assert.ok(INITIAL_TASKS.length >= 7);
  assert.ok(INITIAL_CHAT_CHANNELS.length >= 6);
  assert.ok(INITIAL_CHAT_MESSAGES.length >= 8);
  assert.ok(INITIAL_ANNOUNCEMENTS.length >= 4);
});

test("2. wouldCreateDependencyCycle prevents self-loops and transitive cycles", () => {
  assert.equal(wouldCreateDependencyCycle(INITIAL_TASKS, "task-1", "task-1"), true);

  // task-2 depends on task-1, so making task-2 block task-1 creates a cycle
  const firstTaskWithDep = INITIAL_TASKS.find((t) => t.dependsOnIds.length > 0);
  assert.ok(firstTaskWithDep);
  const blockerId = firstTaskWithDep.dependsOnIds[0];
  assert.equal(
    wouldCreateDependencyCycle(INITIAL_TASKS, firstTaskWithDep.id, blockerId),
    true,
  );
  assert.equal(
    wouldCreateDependencyCycle(INITIAL_TASKS, blockerId, firstTaskWithDep.id),
    false,
  );
});

test("3. computeTaskDependencyLevels assigns strictly higher topological levels to dependents", () => {
  const levels = computeTaskDependencyLevels(INITIAL_TASKS);
  for (const task of INITIAL_TASKS) {
    const level = levels.get(task.id) ?? 0;
    assert.ok(level >= 1 && level <= 4);
    for (const depId of task.dependsOnIds) {
      const predLevel = levels.get(depId) ?? 0;
      if (predLevel < 4) {
        assert.ok(level > predLevel, `${task.id} level (${level}) should exceed blocker ${depId} (${predLevel})`);
      }
    }
  }
});

test("4. getEffectiveTaskStatus marks incomplete tasks with open blockers as Blocked", () => {
  const dependentTask = INITIAL_TASKS.find(
    (t) =>
      t.status !== "Completed" &&
      t.dependsOnIds.some((id) => INITIAL_TASKS.find((p) => p.id === id)?.status !== "Completed"),
  );
  assert.ok(dependentTask);
  assert.equal(getEffectiveTaskStatus(dependentTask, INITIAL_TASKS), "Blocked");

  const completedTask = INITIAL_TASKS.find((t) => t.status === "Completed");
  if (completedTask) {
    assert.equal(getEffectiveTaskStatus(completedTask, INITIAL_TASKS), "Completed");
  }
});

test("5. getDueBucket and PRIORITY_WEIGHT classify dates and priorities consistently", () => {
  assert.equal(getDueBucket(""), "No Due Date");
  assert.equal(getDueBucket("--"), "No Due Date");
  assert.equal(getDueBucket("2000-01-01"), "Overdue");
  assert.equal(getDueBucket("2099-12-31"), "Upcoming");
  assert.ok(PRIORITY_WEIGHT.Critical > PRIORITY_WEIGHT.High);
  assert.ok(PRIORITY_WEIGHT.High > PRIORITY_WEIGHT.Medium);
  assert.ok(PRIORITY_WEIGHT.Medium > PRIORITY_WEIGHT.Low);
});
