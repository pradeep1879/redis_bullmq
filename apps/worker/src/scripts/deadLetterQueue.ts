
import { redis } from "@repo/redis";

// Inspect failed tasks
export const getDeadLetterTasks = async () => {
  const taskIds = await redis.lrange("agent:dead-letter", 0, -1);

  const tasks = await Promise.all(
    taskIds.map(async (taskId) => {
      const task = await redis.hgetall(`task:${taskId}`);

      return {
        taskId,
        ...task,
      };
    })
  );

  return tasks;
};

// Atomically move a failed task back to waiting
const RETRY_DEAD_TASK_SCRIPT = `
  local deadLetterKey = KEYS[1]
  local waitingKey = KEYS[2]
  local taskKey = KEYS[3]

  local taskId = ARGV[1]

  -- 1. Verify task status
  local status = redis.call("HGET", taskKey, "status")

  if status ~= "dead" then
    return -1
  end

  -- 2. Remove task from DLQ
  local removed = redis.call(
    "LREM",
    deadLetterKey,
    1,
    taskId
  )

  if removed == 0 then
    return -2
  end

  -- 3. Preserve previous attempt count
  local attempts = redis.call(
    "HGET",
    taskKey,
    "attempts"
  ) or "0"

  local time = redis.call("TIME")
  local now = (tonumber(time[1]) * 1000)
      + math.floor(tonumber(time[2]) / 1000)

  redis.call("HSET", taskKey,
    "status", "pending",
    "lastAttemptCount", attempts,
    "attempts", "0",
    "manuallyRetriedAt", tostring(now)
  )

  -- Track how many times this task was manually replayed
  redis.call("HINCRBY", taskKey, "manualRetryCount", 1)

  -- 4. Remove old failure information
  redis.call(
    "HDEL",
    taskKey,
    "failedAt",
    "failureReason",
    "workerId",
    "leaseExpiresAt"
  )

  -- 5. Return task to waiting queue
  redis.call("LPUSH", waitingKey, taskId)

  return 1
`;

export const retryDeadTask = async (
  taskId: string
): Promise<boolean> => {
  const result = Number(
    await redis.eval(
      RETRY_DEAD_TASK_SCRIPT,
      3,
      "agent:dead-letter",
      "agent:waiting",
      `task:${taskId}`,
      taskId
    )
  );

  if (result === 1) {
    console.log(`Task ${taskId} manually retried`);
    return true;
  }

  if (result === -1) {
    console.log(`Task ${taskId} is not in dead status`);
  } else if (result === -2) {
    console.log(`Task ${taskId} was not found in DLQ`);
  }

  return false;
};
