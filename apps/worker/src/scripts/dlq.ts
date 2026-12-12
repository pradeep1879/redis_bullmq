import { getDeadLetterTasks, retryDeadTask } from "./deadLetterQueue";


// 1. Inspect DLQ
const tasks = await getDeadLetterTasks();
console.log("Dead tasks:", tasks);

// 2. Retry one failed task
const success = await retryDeadTask("YOUR_TASK_ID");

console.log("Retry successful:", success);

// 3. Inspect DLQ again
console.log(await getDeadLetterTasks());