
import { redis } from "@repo/redis";
import { renewLease } from "./scripts/renewLease";
import { completeTask } from "./scripts/completeTask";

const LEASE_DURATION_MS = 30_000;
const RENEW_INTERVAL_MS = 10_000;
export const blockingRedis = redis.duplicate();


import { executeIdempotently } from "./scripts/executeIdempotently";


export const processTask = async (
  taskId: string,
  workerId: string
) => {
  try {
    console.log("Processing task:", taskId);

    const operationKey = `operation:create-report:${taskId}`;

    const operation = await executeIdempotently(
      operationKey,
      `report-${taskId}`
    );

    if (operation.executed) {
      console.log("Operation executed:", operation.result);
    } else {
      console.log("Duplicate operation prevented:", operation.result);
    }

    const completed = await completeTask(taskId, workerId);

    if (!completed) {
      console.log("Task completion rejected:", taskId);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Task processing failed:", error);
    return false;
  }
};








// export const processTask = async (
//   taskId: string,
//   workerId: string
// ): Promise<boolean> => {
//   const taskKey = `task:${taskId}`;

//   let heartbeat: ReturnType<typeof setInterval> | undefined;
//   let renewalInProgress = false;
//   let leaseLost = false;

//   try {
//     const task = await redis.hgetall(taskKey);

//     if (Object.keys(task).length === 0) {
//       throw new Error(`Task not found: ${taskId}`);
//     }

//     // Register initial ownership.
//     const leaseExpiresAt = Date.now() + LEASE_DURATION_MS;

//     await redis.hset(taskKey, {
//       status: "processing",
//       workerId,
//       startedAt: Date.now().toString(),
//       leaseExpiresAt: leaseExpiresAt.toString(),
//     });

//     await redis.zadd(
//       "agent:leases",
//       leaseExpiresAt,
//       taskId
//     );

//     console.log("Processing task:", taskId);
//     console.log("Owner:", workerId);

//     heartbeat = setInterval(async () => {
//       if (renewalInProgress || leaseLost) return;

//       renewalInProgress = true;

//       try {
//         const renewed = await renewLease(taskId, workerId);

//         if (!renewed) {
//           leaseLost = true;
//           console.error("Lease lost:", taskId);
//           return;
//         }

//         console.log("Lease renewed:", taskId);
//       } catch (error) {
//         console.error("Heartbeat error:", error);
//       } finally {
//         renewalInProgress = false;
//       }
//     }, RENEW_INTERVAL_MS);

//     // Simulate long-running work.
//     await new Promise(resolve => setTimeout(resolve, 35_000));

//     if (leaseLost) {
//       throw new Error("Cannot complete task: lease lost");
//     }

//     // await redis.hset(taskKey, {
//     //   status: "completed",
//     //   completedAt: Date.now().toString(),
//     // });

//     // const completed = await completeTask(taskId, workerId);
//     const completed = await completeTask(taskId, "fake-worker-123");
    
//       if (!completed) {
//         console.error("Could not complete task:", taskId);
//         return false;
//       }

//       console.log("Task completed:", taskId);

//       return true;

//   } catch (error) {
//     console.error("Task processing failed:", error);
//     return false;

//   } finally {
//     if (heartbeat) {
//       clearInterval(heartbeat);
//     }
//   }
// };
