
import { redis } from "@repo/redis";
import { blockingRedis, processTask } from "./processTask";
import { randomUUIDv7 } from "bun";

const workerId = randomUUIDv7();

let isShuttingDown = false;
let shutdownStarted = false;

console.log("Worker started:", workerId);

const sleep = (ms: number) =>
  new Promise(resolve => setTimeout(resolve, ms));

const startWorker = async () => {
  console.log("Worker waiting for tasks...");

  while (!isShuttingDown) {
    let taskId: string | undefined;

    try {
      const result = await blockingRedis.blmove(
        "agent:waiting",
        "agent:processing",
        "RIGHT",
        "LEFT",
        5
      );

      // Timeout or no task available
      if (!result) continue;

      taskId = result;

      console.log("Received task:", taskId);

      const completed = await processTask(taskId, workerId);

      if (completed) {
        console.log("Task acknowledged:", taskId);
      } else {
        console.log("Task requires recovery:", taskId);
      }

      const waiting = await redis.llen("agent:waiting");
      const processing = await redis.llen("agent:processing");

      console.log("Waiting tasks:", waiting);
      console.log("Processing tasks:", processing);

    } catch (error) {
      console.error("Worker error:", taskId, error);

      if (!isShuttingDown) {
        await sleep(2000);
      }
    }
  }

  console.log("Worker loop stopped.");
};

const shutdown = async () => {
  if (shutdownStarted) return;

  shutdownStarted = true;
  isShuttingDown = true;

  console.log("Graceful shutdown requested...");

  try {
    // Wait for the current task and worker loop to finish.
    await workerPromise;

    console.log("Closing Redis connections...");

    await Promise.all([
      blockingRedis.quit(),
      redis.quit()
    ]);

    console.log("Worker shutdown complete.");

  } catch (error) {
    console.error("Shutdown error:", error);
  }
};

const workerPromise = startWorker();

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);

workerPromise.catch(console.error);











// import { redis } from "@repo/redis"
// import { blockingRedis, processTask } from "./processTask";
// import { randomUUIDv7 } from "bun";
// const workerId = randomUUIDv7();
// console.log("Worker started:", workerId);


// // const startWorker = async () => {
// //   console.log("Worker started. Waiting for tasks...");

// //   while(true){  
// //     try {
// //      const result = await blockingRedis.brpop("agent:tasks", 0);

// //     if (!result) continue;

// //     const [queueName, taskId] = result;

// //     const waiting = await redis.llen("agent:tasks");

// //     console.log("Received:", taskId);
// //     console.log("Remaining waiting tasks:", waiting);

// //     await processTask(taskId);
// //     } catch (error) {
// //       console.error("Worker queue error:", error);
// //       // avoid a tight error loop if Redis is unavailable
// //       await new Promise((resolve) => setTimeout(resolve, 2000));
// //     }
// //   }
// // }


// const startWorker = async () => {
//   console.log("Worker started. Waiting for tasks...");

//   while (true) {
//     let taskId: string | undefined;

//     try {
//       // atomically move task from waiting to processing
//       const result = await blockingRedis.blmove(
//         "agent:waiting",
//         "agent:processing",
//         "RIGHT",
//         "LEFT",
//         0
//       );
//       console.log("Processing tasks:",await redis.llen("agent:processing"));

//       if (!result) continue;

//       taskId = result;

//       console.log("Received task:", taskId);

//       const completed = await processTask(taskId, workerId);

//       if (completed) {
//         console.log("Task acknowledged:", taskId);
//       } else {
//         console.log("Task requires recovery:", taskId);
//       }
//       console.log("Removed from processing:", taskId);

//       const waiting = await redis.llen("agent:waiting");
//       const processing = await redis.llen("agent:processing");

//       console.log("Waiting tasks:", waiting);
//       console.log("Processing tasks:", processing);

//     } catch (error) {
//       console.error("Worker error:", taskId, error);

    
//     }
//   }
// };


// startWorker().catch(console.error)