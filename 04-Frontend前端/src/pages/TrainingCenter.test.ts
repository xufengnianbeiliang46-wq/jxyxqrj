import { describe, expect, it } from "vitest";
import { createTrainingTask } from "../training/TrainingTask";
import { filterTrainingTasks, formatAccuracy, trainingDifficultyLabel, trainingTaskTypeLabel } from "./TrainingCenter";

describe("TrainingCenter helpers", () => {
  const tasks = [
    createTrainingTask({
      type: "opening",
      title: "开局识别：中炮开局",
      fen: "fen-opening",
      moves: ["炮二平五", "马8进7"],
      bestMove: "炮二平五",
      answer: "中炮开局",
      explanation: "中炮体系训练",
      difficulty: "easy",
      sourceId: "opening-source"
    }),
    createTrainingTask({
      type: "review",
      title: "复盘训练：第 2 步",
      fen: "fen-review",
      moves: ["炮二平五"],
      bestMove: "马8进7",
      answer: "马8进7",
      explanation: "复盘原局走法",
      difficulty: "medium",
      sourceId: "game-source"
    })
  ];

  it("filters tasks by title, type, answer, and fen", () => {
    expect(filterTrainingTasks(tasks, "中炮").map((task) => task.id)).toEqual([tasks[0].id]);
    expect(filterTrainingTasks(tasks, "review").map((task) => task.id)).toEqual([tasks[1].id]);
    expect(filterTrainingTasks(tasks, "马8进7").map((task) => task.id)).toEqual([tasks[0].id, tasks[1].id]);
    expect(filterTrainingTasks(tasks, "fen-review").map((task) => task.id)).toEqual([tasks[1].id]);
  });

  it("formats training labels and accuracy", () => {
    expect(trainingTaskTypeLabel("opening")).toBe("开局");
    expect(trainingTaskTypeLabel("review")).toBe("复盘");
    expect(trainingDifficultyLabel("medium")).toBe("进阶");
    expect(formatAccuracy(66.7)).toBe("66.7%");
    expect(formatAccuracy(100)).toBe("100%");
  });
});
