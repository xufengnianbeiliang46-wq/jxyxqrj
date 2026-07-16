import { describe, expect, it } from "vitest";
import { createTrainingTask } from "../training/TrainingTask";
import { createTrainingSubmissionResult, filterCareerTrainingTasks } from "./CareerTrainingCenter";

describe("CareerTrainingCenter helpers", () => {
  const tasks = [
    createTrainingTask({
      type: "opening",
      title: "开局识别",
      fen: "fen-opening",
      moves: ["炮二平五"],
      bestMove: "炮二平五",
      answer: "中炮",
      explanation: "开局",
      difficulty: "easy",
      sourceId: "opening"
    }),
    createTrainingTask({
      type: "mistake",
      title: "错题训练：第 6 步",
      fen: "fen-mistake",
      moves: ["原走法：马8进7"],
      bestMove: "车九平八",
      answer: "车九平八",
      explanation: "错题",
      difficulty: "hard",
      sourceId: "review-a",
      targetMoveNumber: 6,
      originalMove: "马8进7",
      scoreGap: 320,
      hiddenAnswer: true
    })
  ];

  it("filters career training to mistake tasks", () => {
    expect(filterCareerTrainingTasks(tasks).map((task) => task.type)).toEqual(["mistake"]);
  });

  it("creates a visible submission result after hidden-answer training", () => {
    expect(createTrainingSubmissionResult(tasks[1], "车九平八", true)).toMatchObject({
      isCorrect: true,
      userMove: "车九平八",
      originalMove: "马8进7",
      bestMove: "车九平八",
      scoreGap: 320
    });
  });
});
