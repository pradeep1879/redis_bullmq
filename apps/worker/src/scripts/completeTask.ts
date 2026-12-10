
import { redis } from "@repo/redis";

const COMPLETE_TASK_SCRIPT = `
  local taskKey = KEYS[1]
  local processingKey = KEYS[2]
  local leaseKey = KEYS[3]

  local taskId = ARGV[1]
  local workerId = ARGV[2]
  local now = tonumber(ARGV[3])

  -- 1. Verify ownership.
  local currentWorker = redis.call(
    "HGET",
    taskKey,
    "workerId"
  )

  if currentWorker ~= workerId then
    return -1
  end

  -- 2. Verify task status.
  local status = redis.call(
    "HGET",
    taskKey,
    "status"
  )

  if status ~= "processing" then
    return -2
  end

  -- 3. Verify lease validity.
  local expiration = tonumber(
    redis.call("HGET", taskKey, "leaseExpiresAt")
  )

  if not expiration or expiration <= now then
    return -3
  end

  -- 4. Mark task completed.
  redis.call(
    "HSET",
    taskKey,
    "status", "completed",
    "completedAt", tostring(now)
  )

  -- 5. Remove task from processing.
  redis.call(
    "LREM",
    processingKey,
    1,
    taskId
  )

  -- 6. Remove task from lease index.
  redis.call(
    "ZREM",
    leaseKey,
    taskId
  )

  -- 7. Remove expired ownership metadata.
  redis.call(
    "HDEL",
    taskKey,
    "leaseExpiresAt"
  )

  return 1
`;

export const completeTask = async (
  taskId: string,
  workerId: string
): Promise<boolean> => {
  const result = Number(
    await redis.eval(
      COMPLETE_TASK_SCRIPT,
      3,
      `task:${taskId}`,
      "agent:processing",
      "agent:leases",
      taskId,
      workerId,
      Date.now().toString()
    )
  );

  if (result === 1) return true;

  if (result === -1) {
    console.error("Completion rejected: worker does not own task");
  } else if (result === -2) {
    console.error("Completion rejected: task is not processing");
  } else if (result === -3) {
    console.error("Completion rejected: lease expired");
  }

  return false;
};
