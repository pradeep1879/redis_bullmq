import { redis } from "@repo/redis";

const RENEW_LEASE_SCRIPT = `
  local taskKey = KEYS[1]
  local leaseKey = KEYS[2]

  local taskId = ARGV[1]
  local workerId = ARGV[2]
  local now = tonumber(ARGV[3])
  local nextExpiration = tonumber(ARGV[4])

  -- Check current ownership.
  local currentWorker = redis.call(
    "HGET",
    taskKey,
    "workerId"
  )

  if currentWorker ~= workerId then
    return 0
  end

  -- Check task status.
  local status = redis.call(
    "HGET",
    taskKey,
    "status"
  )

  if status ~= "processing" then
    return 0
  end

  -- Check whether the existing lease has expired.
  local currentExpiration = tonumber(
    redis.call("HGET", taskKey, "leaseExpiresAt")
  )

  if not currentExpiration or currentExpiration <= now then
    return 0
  end

  -- Update both Redis structures atomically.
  redis.call(
    "HSET",
    taskKey,
    "leaseExpiresAt",
    tostring(nextExpiration)
  )

  redis.call(
    "ZADD",
    leaseKey,
    nextExpiration,
    taskId
  )

  return 1
`;

export const renewLease = async (
  taskId: string,
  workerId: string
) => {
  const now = Date.now();
  const nextExpiration = now + 30_000;

  const result = await redis.eval(
    RENEW_LEASE_SCRIPT,
    2,
    `task:${taskId}`,
    "agent:leases",
    taskId,
    workerId,
    now.toString(),
    nextExpiration.toString()
  );

  return result === 1;
};