import express, { type Request, type Response } from 'express'
import { taskQueue } from './taskQueue';
import { createTaskFlow } from './taskFlow';

const app = express();

app.use(express.json());
app.get("/health", (req: Request, res: Response) => {
  res.send("OK")
});

app.post("/api/v1/task", async (req: Request, res: Response) => {
  const { taskId, prompt, duration, shouldFail, priority, delay } = req.body;

  const job = await taskQueue.add("execute-task", 
    {
      taskId,
      prompt,
      duration,
      shouldFail
    },
    {
      jobId: taskId,
      priority,
      delay,
    },
    
  );

  res.status(202).json({
    jobId: job.id,
    status: "queued"
  })

})


app.get("/api/v1/task/:jobId", async (req: Request, res: Response) => {
  const jobId = req.params.jobId;
  if(!jobId || typeof jobId !== "string") {
    return res.status(400).json({message: "Invalid job Id"});
  }

  const job = await taskQueue.getJob(jobId);
  if(!job){
    return res.status(404).json({
      message: "Job not found"
    });
  }

  const state = await job.getState()

  res.status(200).json({
    jobId: job.id,
    state,
    progress: job.progress,
    result: job.returnvalue,
    failedReason: job.failedReason
  })
})

app.get("/api/v1/queue/stats", async (req: Request, res: Response) => {
  const counts = await taskQueue.getJobCounts(
    "waiting",
    "active",
    "completed",
    "failed",
    "delayed",
    "prioritized"
  );

  res.json(counts);
});


app.post("/api/v1/report", async (req: Request, res: Response) => {
  const { reportId } = req.body;

  const flow = await createTaskFlow(reportId);

  res.status(202).json({
    jobId: flow.job.id,
    reportId,
    status: "queued",
  });
});


app.listen(process.env.PORT, () => {
  console.log(`Server is running on port ${process.env.PORT}`)
})

