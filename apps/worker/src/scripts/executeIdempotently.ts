
import { redis } from "@repo/redis";

const EXECUTE_IDEMPOTENTLY_SCRIPT = `
  local operationKey = KEYS[1]
  local result = ARGV[1]

  local existingResult = redis.call("GET", operationKey)

  if existingResult then
    return { 0, existingResult }
  end

  redis.call("SET", operationKey, result)

  return { 1, result }
`;

export const executeIdempotently = async (
  operationKey: string,
  result: string
) => {
  const response = await redis.eval(
    EXECUTE_IDEMPOTENTLY_SCRIPT,
    1,
    operationKey,
    result
  ) as [number, string];

  return {
    executed: Number(response[0]) === 1,
    result: response[1],
  };
};
