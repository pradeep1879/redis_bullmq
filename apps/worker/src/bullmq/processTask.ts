import { Job } from "bullmq";


interface TaskData {
  taskId: string;
  prompt: string;
  duration: number;
  shouldFail: boolean;
}

export const processTask = async (job: Job<TaskData>) => {
  const { taskId, prompt, duration, shouldFail } = job.data;

  console.log(`Attempt: ${job.attemptsMade + 1}`);
  console.log(`[START] ${job.id} - ${new Date().toISOString()}`);

  console.log(`Processing task: ${taskId}`);
  console.log(`Prompt: ${prompt}`);

  const stages = [
    "Analyzing repository",
    "Planning changes",
    "Executing changes",
    "Verifying results",
  ];

  const stageDuration = duration / stages.length;

  for(let i = 0; i < stages.length; i++){
    console.log(stages[i]);

    await Bun.sleep(stageDuration);

    if(shouldFail && i === 2){
      throw new Error(`Task ${taskId} failed`)
    }

    const progress = ((i + 1) / stages.length) * 100;

    await job.updateProgress(progress)

  }
  console.log(`Task completed: ${taskId}`);
  console.log(`[END] ${job.id} - ${new Date().toISOString()}`);
  return {
    taskId,
    message: "Task executed successfully",
  };

}