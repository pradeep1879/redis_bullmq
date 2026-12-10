import { redis } from "@repo/redis"
import { blockingRedis, processTask } from "./processTask";
import { randomUUIDv7 } from "bun";
const workerId = randomUUIDv7();
console.log("Worker started:", workerId);


// const startWorker = async () => {
//   console.log("Worker started. Waiting for tasks...");

//   while(true){  
//     try {
//      const result = await blockingRedis.brpop("agent:tasks", 0);

//     if (!result) continue;

//     const [queueName, taskId] = result;

//     const waiting = await redis.llen("agent:tasks");

//     console.log("Received:", taskId);
//     console.log("Remaining waiting tasks:", waiting);

//     await processTask(taskId);
//     } catch (error) {
//       console.error("Worker queue error:", error);
//       // avoid a tight error loop if Redis is unavailable
//       await new Promise((resolve) => setTimeout(resolve, 2000));
//     }
//   }
// }


const startWorker = async () => {
  console.log("Worker started. Waiting for tasks...");

  while (true) {
    let taskId: string | undefined;

    try {
      // atomically move task from waiting to processing
      const result = await blockingRedis.blmove(
        "agent:waiting",
        "agent:processing",
        "RIGHT",
        "LEFT",
        0
      );
      console.log("Processing tasks:",await redis.llen("agent:processing"));

      if (!result) continue;

      taskId = result;

      console.log("Received task:", taskId);

      const completed = await processTask(taskId, workerId);

      if (completed) {
        console.log("Task acknowledged:", taskId);
      } else {
        console.log("Task requires recovery:", taskId);
      }
      console.log("Removed from processing:", taskId);

      const waiting = await redis.llen("agent:waiting");
      const processing = await redis.llen("agent:processing");

      console.log("Waiting tasks:", waiting);
      console.log("Processing tasks:", processing);

    } catch (error) {
      console.error("Worker error:", taskId, error);

      // Important: Do not remove failed tasks from processing.
      // We will implement recovery in the next part.
    }
  }
};


startWorker().catch(console.error)