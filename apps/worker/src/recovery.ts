import { redis } from "@repo/redis";
import { recoverTask } from "./scripts/recoverTask";

const RECOVERY_INTERVAL = 5_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const startRecoveryLoop = async () => {
  console.log("Recovery loop started...")

  while(true){
    try {
      // find task whose lease expiration is <= current time.
      const expiredTask = await redis.zrangebyscore(
        "agent:lease",
        0,
        Date.now(),
        "LIMIT",
        0,
        100
      );

      if(expiredTask.length > 0){
        console.log("Expired tasks found:", expiredTask.length)
      }
      for(const taskId of expiredTask){
        await recoverTask(taskId)
      }
    } catch (error) {
      console.error("Recovery loop error:", error)
    }
    await sleep(RECOVERY_INTERVAL);
  }
}