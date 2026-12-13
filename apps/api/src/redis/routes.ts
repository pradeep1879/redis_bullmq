import express from 'express'
import { createTask, getTask } from './controllers';

const router = express.Router();

router.post("/task", createTask)
router.get("/:taskId/task", getTask)

export default router;