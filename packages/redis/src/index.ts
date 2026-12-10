import Redis from "ioredis";

export const redis = new Redis(
  process.env.REDIS_URL!,
  {
    maxRetriesPerRequest: null,
    enableReadyCheck: false
  }
);

redis.on("connect", () => {
  console.log("Redis connected")
})

redis.on("ready", () => {
  console.log("Redis is ready to accept commands");
});

redis.on("error", (error) => {
  console.log("Error while conneting to redis:", error.message)
})