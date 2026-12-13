import { taskWorker } from "./taskWorker";
import "./queueEvents"
import "./flowWorker"
import { queueEvents } from "./queueEvents";
import { redis } from "@repo/redis";

console.log("BullMQ Worker started");

taskWorker.on("error", (error) => {
  console.error("Worker error:", error);
});


let isShuttingDown = false;

export const shutDown = async () => {
  if(isShuttingDown) return;

  isShuttingDown = true;

  console.log("Shutdown requested")

  await taskWorker.close();
  console.log("Worker closed.")

  await queueEvents.close();
  console.log("QueueEvents are closed.")

  await redis.quit();
  console.log("Redis connection closed")

  process.exit(0);
}

process.on("SIGINT", shutDown)
process.on("SIGTERM", shutDown)
