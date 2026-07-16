import type { EngineAdapter, EngineAnalysisRequest, EngineAnalysisResult } from "./EngineAdapter";

export type AnalysisTaskStatus = "pending" | "running" | "completed" | "cancelled" | "failed";

export interface AnalysisQueueTask {
  id: string;
  request: EngineAnalysisRequest;
  status: AnalysisTaskStatus;
  createdAt: string;
  promise: Promise<EngineAnalysisResult>;
}

interface InternalAnalysisTask extends AnalysisQueueTask {
  resolve: (result: EngineAnalysisResult) => void;
  reject: (error: Error) => void;
}

export class AnalysisQueue {
  private readonly tasks: InternalAnalysisTask[] = [];
  private processing = false;

  constructor(private readonly adapter: EngineAdapter) {}

  addTask(request: EngineAnalysisRequest): AnalysisQueueTask {
    const id = createTaskId(request);
    let resolveTask: (result: EngineAnalysisResult) => void = () => undefined;
    let rejectTask: (error: Error) => void = () => undefined;
    const promise = new Promise<EngineAnalysisResult>((resolve, reject) => {
      resolveTask = resolve;
      rejectTask = reject;
    });
    const task: InternalAnalysisTask = {
      id,
      request,
      status: "pending",
      createdAt: new Date().toISOString(),
      promise,
      resolve: resolveTask,
      reject: rejectTask
    };

    this.tasks.push(task);

    return task;
  }

  cancelTask(id: string): boolean {
    const task = this.tasks.find((item) => item.id === id);

    if (!task || task.status !== "pending") {
      return false;
    }

    task.status = "cancelled";
    task.reject(new Error("分析任务已取消"));

    return true;
  }

  async processQueue(): Promise<void> {
    if (this.processing) {
      return;
    }

    this.processing = true;

    try {
      for (const task of this.tasks) {
        if (task.status !== "pending") {
          continue;
        }

        task.status = "running";

        try {
          const result = await this.adapter.analyze(task.request);
          task.status = "completed";
          task.resolve(result);
        } catch (error) {
          task.status = "failed";
          task.reject(error instanceof Error ? error : new Error("分析任务失败"));
        }
      }
    } finally {
      this.processing = false;
      this.removeFinishedTasks();
    }
  }

  getPendingCount(): number {
    return this.tasks.filter((task) => task.status === "pending").length;
  }

  private removeFinishedTasks(): void {
    const activeTasks = this.tasks.filter((task) => task.status === "pending" || task.status === "running");
    this.tasks.length = 0;
    this.tasks.push(...activeTasks);
  }
}

function createTaskId(request: EngineAnalysisRequest): string {
  const source = `${request.fen}:${request.depth ?? "auto"}:${Date.now()}:${Math.random()}`;
  let hash = 0;

  for (let index = 0; index < source.length; index += 1) {
    hash = (hash * 31 + source.charCodeAt(index)) >>> 0;
  }

  return `analysis-${hash.toString(16)}`;
}
