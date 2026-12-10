
import { redis } from "@repo/redis";

const RECOVER_TASK_SCRIPT = `
  local taskKey = KEYS[1]
  local waitingKey = KEYS[2]
  local processingKey = KEYS[3]
  local leaseKey = KEYS[4]

  local taskId = ARGV[1]
  local now = tonumber(ARGV[2])

  -- 1. Verify task status.
  local status = redis.call(
    "HGET",
    taskKey,
    "status"
  )

  if status ~= "processing" then
    return -1
  end

  -- 2. Read current lease expiration.
  local expiration = tonumber(
    redis.call("HGET", taskKey, "leaseExpiresAt")
  )

  if not expiration or expiration > now then
    return -2
  end

  -- 3. Verify Sorted Set expiration too.
  local score = redis.call(
    "ZSCORE",
    leaseKey,
    taskId
  )

  if not score or tonumber(score) > now then
    return -3
  end

  -- 4. Remove from processing.
  redis.call(
    "LREM",
    processingKey,
    1,
    taskId
  )

  -- 5. Remove from lease index.
  redis.call(
    "ZREM",
    leaseKey,
    taskId
  )

  -- 6. Reset task ownership.
  redis.call(
    "HSET",
    taskKey,
    "status", "pending"
  )

  redis.call(
    "HDEL",
    taskKey,
    "workerId",
    "leaseExpiresAt"
  )

  -- 7. Make task available again.
  redis.call(
    "LPUSH",
    waitingKey,
    taskId
  )

  return 1
`;

export const recoverTask = async (
  taskId: string
): Promise<boolean> => {
  const result = Number(
    await redis.eval(
      RECOVER_TASK_SCRIPT,
      4,
      `task:${taskId}`,
      "agent:waiting",
      "agent:processing",
      "agent:leases",
      taskId,
      Date.now().toString()
    )
  );

  if (result === 1) {
    console.log("Task recovered:", taskId);
    return true;
  }

  console.log("Task not recovered:", taskId, "Reason:", result);
  return false;
};
