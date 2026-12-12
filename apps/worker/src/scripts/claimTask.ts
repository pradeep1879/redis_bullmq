
import { redis } from "@repo/redis";

const CLAIM_TASK_SCRIPT = `
  local waitingKey = KEYS[1]
  local processingKey = KEYS[2]
  local leaseKey = KEYS[3]
  local deadLetterKey = KEYS[4]

  local workerId = ARGV[1]
  local leaseDuration = tonumber(ARGV[2])

  -- 1. Get oldest task
  local taskId = redis.call("RPOP", waitingKey)

  -- 2. No task available
  if not taskId then
    return nil
  end

  -- 3. Construct task key
  local taskKey = "task:" .. taskId

  -- 4. Read attempt information
  local attempts = tonumber(
    redis.call("HGET", taskKey, "attempts") or "0"
  )

  local maxAttempts = tonumber(
    redis.call("HGET", taskKey, "maxAttempts") or "3"
  )

  -- 5. Check maximum attempts
  if attempts >= maxAttempts then
    redis.call("HSET", taskKey, "status", "dead")
    redis.call("LPUSH", deadLetterKey, taskId)
    return nil
  end

  attempts = attempts + 1

  -- 6. Get Redis server time
  local time = redis.call("TIME")
  local now = (tonumber(time[1]) * 1000)
      + math.floor(tonumber(time[2]) / 1000)

  local leaseExpiresAt = now + leaseDuration

  -- 7. Move to processing
  redis.call("LPUSH", processingKey, taskId)

  -- 8. Register ownership and attempts
  redis.call("HSET", taskKey,
    "status", "processing",
    "workerId", workerId,
    "startedAt", tostring(now),
    "leaseExpiresAt", tostring(leaseExpiresAt),
    "attempts", tostring(attempts)
  )

  -- 9. Register lease
  redis.call("ZADD", leaseKey, leaseExpiresAt, taskId)

  return { taskId, tostring(leaseExpiresAt) }

`;

const LEASE_DURATION_MS = 30_000;

export const claimTask = async (
  workerId: string
): Promise<{ taskId: string; leaseExpiresAt: number } | null> => {
  const result = await redis.eval(
    CLAIM_TASK_SCRIPT,
    4,
    "agent:waiting",
    "agent:processing",
    "agent:leases",
    "agent:dead-letter",
    workerId,
    LEASE_DURATION_MS.toString()
  ) as [string, string] | null;

  if (!result) {
    return null;
  }

  return {
    taskId: result[0],
    leaseExpiresAt: Number(result[1]),
  };
};
