import { Worker } from "bullmq";
import { redis } from "@repo/redis";
import { processTask } from "./processTask";

export const taskWorker = new Worker(
  "agent-task",
  async (job) => {
    return await processTask(job);
  },
  {
    connection: redis,
    concurrency: 3,
  }
);


// export const taskWorker = new Worker(
//   "agent-task",
//   processTask,
//   {
//     connection: redis,
//     concurrency: 3,
//   }
// );