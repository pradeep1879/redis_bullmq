import { redis } from "@repo/redis";
import { QueueEvents } from "bullmq";

export const queueEvents = new QueueEvents("agent-task", {
  connection: redis
});

queueEvents.on("waiting", ({jobId}) => {
  console.log(`[Waiting] ${jobId}`)
});

queueEvents.on("active", ({jobId}) => {
  console.log(`[Active] ${jobId}`)
});

queueEvents.on("progress", ({jobId, data}) => {
  console.log(`[Progress] ${jobId}: ${data}`)
});

queueEvents.on("completed", ({jobId, returnvalue}) => {
  console.log(`[Completed] ${jobId}`, returnvalue)
});

queueEvents.on("failed", ({ jobId, failedReason }) => {
  console.log(`[FAILED] ${jobId}: ${failedReason}`);
});

queueEvents.on("stalled", ({ jobId }) => {
  console.log(`[STALLED] ${jobId}`);
});

queueEvents.on("duplicated", ({ jobId }) => {
  console.log(`[DUPLICATED] ${jobId}`);
});

queueEvents.on("error", (error) => {
  console.error("QueueEvents error:", error);
});