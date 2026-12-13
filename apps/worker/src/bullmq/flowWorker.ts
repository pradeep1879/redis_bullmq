import { redis } from "@repo/redis";
import { Worker } from "bullmq";

export const flowWorker = new Worker("report-task", 
  async (job) => {
    console.log("Generating report:", job.data.reportId);

    const childrenValues = await job.getChildrenValues();
    console.log("Children results:", childrenValues);

    await Bun.sleep(2000);

    return {
      reportId: job.data.reportId,
      results: Object.values(childrenValues),
      message: "Report generated successfully"
    }
  },{
    connection: redis,
    concurrency: 1
  }
);

flowWorker.on("error", (error) => {
  console.log("Flow worker error:", error);
})