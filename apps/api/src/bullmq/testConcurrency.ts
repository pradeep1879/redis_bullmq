import { taskQueue } from "./taskQueue";

await Promise.all(
  Array.from({ length: 6 }, (_, i) =>
    taskQueue.add("execute-task", {
      taskId: `concurrency-${i + 1}`,
      prompt: "Testing concurrency",
      duration: 10000,
      shouldFail: false,
    })
  )
);

console.log("All 6 jobs submitted");

await taskQueue.close();