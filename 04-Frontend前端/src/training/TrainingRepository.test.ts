import { describe, expect, it } from "vitest";
import { MemoryGameStorage } from "../game/GameRepository";
import { TrainingRepository } from "./TrainingRepository";
import { createTrainingTask } from "./TrainingTask";

describe("TrainingRepository", () => {
  it("saves, lists, and searches training tasks", () => {
    const repository = new TrainingRepository(new MemoryGameStorage());
    const openingTask = createTask("opening-source", "开局识别：中炮开局", "opening", "中炮开局");
    const reviewTask = createTask("review-source", "复盘训练：第 2 步", "review", "马8进7");

    repository.saveTask(openingTask);
    repository.saveTask(reviewTask);

    expect(repository.listTasks()).toHaveLength(2);
    expect(repository.searchTasks("中炮").map((task) => task.id)).toEqual([openingTask.id]);
    expect(repository.searchTasks("马8进7").map((task) => task.id)).toEqual([reviewTask.id]);
  });

  it("completes tasks and calculates statistics", () => {
    const repository = new TrainingRepository(new MemoryGameStorage());
    const correctTask = createTask("opening-source", "开局识别：中炮开局", "opening", "中炮开局");
    const wrongTask = createTask("review-source", "复盘训练：第 2 步", "review", "马8进7");

    repository.saveTask(correctTask);
    repository.saveTask(wrongTask);
    repository.completeTask(correctTask.id, true);
    repository.completeTask(wrongTask.id, false);

    expect(repository.listTasks().find((task) => task.id === correctTask.id)?.correctCount).toBe(1);
    expect(repository.getStatistics()).toEqual({
      completedCount: 2,
      correctCount: 1,
      accuracy: 50
    });
  });

  it("keeps completion state when an existing task is saved again", () => {
    const repository = new TrainingRepository(new MemoryGameStorage());
    const task = createTask("opening-source", "开局识别：中炮开局", "opening", "中炮开局");

    repository.saveTask(task);
    repository.completeTask(task.id, true);
    repository.saveTask({ ...task, explanation: "重新生成后的说明" });

    const savedTask = repository.listTasks()[0];

    expect(savedTask.completedAt).not.toBeNull();
    expect(savedTask.correctCount).toBe(1);
    expect(savedTask.explanation).toBe("重新生成后的说明");
  });
});

function createTask(sourceId: string, title: string, type: "opening" | "review", answer: string) {
  return createTrainingTask({
    type,
    title,
    fen: "fen-training",
    moves: ["炮二平五"],
    bestMove: answer,
    answer,
    explanation: "训练说明",
    difficulty: "easy",
    sourceId,
    createdAt: "2026-07-16T08:00:00.000Z"
  });
}
