
import type { Request, Response } from "express";
import { redis } from "@repo/redis";
import { randomUUIDv7 } from "bun";

// export const createTask = async (req: Request, res: Response) => {
//   try {
//     const { prompt, taskType } = req.body;

//     if (!prompt || typeof prompt !== "string") {
//       return res.status(400).json({
//         success: false,
//         message: "Prompt is required and must be a string",
//       });
//     }

//     const taskId = randomUUIDv7();

//     const taskKey = `task:${taskId}`;

//     await redis.hset(taskKey, {
//       prompt,
//       taskType: taskType || "analyze",
//       status: "pending",
//       createdAt: new Date().toISOString(),
//     });

//     // add task id to redis list;

//     await redis.lpush("agent:tasks", taskId)

//     return res.status(201).json({
//       success: true,
//       taskId,
//       status: "pending",
//     });

//   } catch (error) {
//     console.error("Task creation failed:", error);

//     return res.status(500).json({
//       success: false,
//       message: "Internal server error",
//     });
//   }
// };


export const createTask = async (req: Request, res: Response) => { 
  try {
    const { prompt, taskType } = req.body;

    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({
        success: false,
        message: "Prompt is required",
      });
    }

    const taskId = randomUUIDv7();
    const taskKey = `task:${taskId}`;

    // Store task information
    await redis.hset(taskKey, {
      prompt,
      taskType: taskType || "analyze",
      status: "pending",
      createdAt: new Date().toISOString(),
    });

    // Add task to waiting queue
    await redis.lpush("agent:waiting", taskId);

    return res.status(201).json({
      success: true,
      taskId,
      status: "pending",
    });

  } catch (error) {
    console.error("Task creation failed:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create task",
    });
  }
};


export const getTask = async (req: Request, res: Response) => {
  try {
    const { taskId } = req.params;
    if(!taskId || typeof taskId !== "string"){
      throw new Error("TaskId is invalid")
    }

    const task = await redis.hgetall(`task:${taskId}`)

    if(Object.keys(task).length === 0){
      return res.status(400).json({
        success: false,
        message: "Task not found"
      })
    }

    return res.status(200).json({
      success: true,
      taskId,
      task,
    });
  } catch (error) {
    console.error("Error fetching task:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
}
