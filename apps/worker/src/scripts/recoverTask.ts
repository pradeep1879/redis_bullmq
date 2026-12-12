
import { redis } from "@repo/redis";

const RECOVER_TASK_SCRIPT = `
  local taskKey = KEYS[1]
  local waitingKey = KEYS[2]
  local processingKey = KEYS[3]
  local leaseKey = KEYS[4]
  local deadLetterKey = KEYS[5]

  local taskId = ARGV[1]

  -- Get current time from Redis server
  local time = redis.call("TIME")
  local now = (tonumber(time[1]) * 1000)
      + math.floor(tonumber(time[2]) / 1000)

  -- 1. Verify task status
  local status = redis.call("HGET", taskKey, "status")

  if status ~= "processing" then
    return -1
  end

  -- 2. Read current lease expiration
  local expiration = tonumber(
    redis.call("HGET", taskKey, "leaseExpiresAt")
  )

  if not expiration or expiration > now then
    return -2
  end

  -- 3. Verify Sorted Set expiration
  local score = redis.call("ZSCORE", leaseKey, taskId)

  if not score or tonumber(score) > now then
    return -3
  end

  -- 4. Read attempt information
  local attempts = tonumber(
    redis.call("HGET", taskKey, "attempts") or "0"
  )

  local maxAttempts = tonumber(
    redis.call("HGET", taskKey, "maxAttempts") or "3"
  )

  -- 5. Remove from processing and lease index
  redis.call("LREM", processingKey, 1, taskId)
  redis.call("ZREM", leaseKey, taskId)

  -- 6. Remove previous ownership
  redis.call(
    "HDEL",
    taskKey,
    "workerId",
    "leaseExpiresAt"
  )

  -- 7. Maximum attempts reached: move to DLQ
  if attempts >= maxAttempts then
    redis.call("HSET", taskKey,
      "status", "dead",
      "failedAt", tostring(now),
      "failureReason", "Maximum attempts exceeded"
    )

    redis.call("LPUSH", deadLetterKey, taskId)

    return 2
  end

  -- 8. Attempts remaining: requeue
  redis.call("HSET", taskKey, "status", "pending")

  redis.call("LPUSH", waitingKey, taskId)

  return 1
`;

export const recoverTask = async (
  taskId: string
): Promise<boolean> => {
  const result = Number(
    await redis.eval(
      RECOVER_TASK_SCRIPT,
      5,
      `task:${taskId}`,
      "agent:waiting",
      "agent:processing",
      "agent:leases",
      "agent:dead-letter",
      taskId
    )
  );

  if (result === 1) {
    console.log(`Task ${taskId} recovered and requeued`);
    return true;
  }

  if (result === 2) {
    console.log(`Task ${taskId} moved to dead-letter queue`);
    return true;
  }

  if (result === -1) {
    console.log(`Task ${taskId} is not processing`);
  } else if (result === -2) {
    console.log(`Task ${taskId} lease has not expired`);
  } else if (result === -3) {
    console.log(`Task ${taskId} lease index is missing or not expired`);
  }

  return false;
};




// import { redis } from "@repo/redis";

// // const RECOVER_TASK_SCRIPT = `
// //   local taskKey = KEYS[1]
// //   local waitingKey = KEYS[2]
// //   local processingKey = KEYS[3]
// //   local leaseKey = KEYS[4]

// //   local taskId = ARGV[1]
// //   local now = tonumber(ARGV[2])

// //   -- 1. Verify task status.
// //   local status = redis.call(
// //     "HGET",
// //     taskKey,
// //     "status"
// //   )

// //   if status ~= "processing" then
// //     return -1
// //   end

// //   -- 2. Read current lease expiration.
// //   local expiration = tonumber(
// //     redis.call("HGET", taskKey, "leaseExpiresAt")
// //   )

// //   if not expiration or expiration > now then
// //     return -2
// //   end

// //   -- 3. Verify Sorted Set expiration too.
// //   local score = redis.call(
// //     "ZSCORE",
// //     leaseKey,
// //     taskId
// //   )

// //   if not score or tonumber(score) > now then
// //     return -3
// //   end

// //   -- 4. Remove from processing.
// //   redis.call(
// //     "LREM",
// //     processingKey,
// //     1,
// //     taskId
// //   )

// //   -- 5. Remove from lease index.
// //   redis.call(
// //     "ZREM",
// //     leaseKey,
// //     taskId
// //   )

// //   -- 6. Reset task ownership.
// //   redis.call(
// //     "HSET",
// //     taskKey,
// //     "status", "pending"
// //   )

// //   redis.call(
// //     "HDEL",
// //     taskKey,
// //     "workerId",
// //     "leaseExpiresAt"
// //   )

// //   -- 7. Make task available again.
// //   redis.call(
// //     "LPUSH",
// //     waitingKey,
// //     taskId
// //   )

// //   return 1
// // `;

// export const recoverTask = async (
//   taskId: string
// ): Promise<boolean> => {
//   const result = Number(
//     await redis.eval(
//       RECOVER_TASK_SCRIPT,
//       4,
//       `task:${taskId}`,
//       "agent:waiting",
//       "agent:processing",
//       "agent:leases",
//       taskId,
//       Date.now().toString()
//     )
//   );

//   if (result === 1) {
//     console.log("Task recovered:", taskId);
//     return true;
//   }

//   console.log("Task not recovered:", taskId, "Reason:", result);
//   return false;
// };
