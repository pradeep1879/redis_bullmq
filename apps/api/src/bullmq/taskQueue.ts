import { redis } from '@repo/redis';
import { Queue } from 'bullmq'

export const taskQueue = new Queue("agent-task", {
  connection: redis, 

  defaultJobOptions: {
    attempts: 3,

    backoff:{
      type: "exponential",
      delay: 2000,
    },
    removeOnComplete: false,
    removeOnFail: false,
  }
});
