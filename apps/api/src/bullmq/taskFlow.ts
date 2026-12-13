import { FlowProducer } from "bullmq";
import { redis } from "bun";

export const flowProducer = new FlowProducer({
  connection: redis
});

export const createTaskFlow = async (reportId: string) => {
  return await flowProducer.add({
    name: "generate-report",
    queueName: "report-task",
    data:{
      reportId
    },
    children: [
      {
        name: "analyze-frontend",
        queueName: "agent-task",
        data:{
          taskId: `${reportId}-frontend`,
          prompt: "Analyze-frontend",
          duration: 5000,
          shouldFail: false,
        }
      },
      {
        name: "analyze-backend",
        queueName: "agent-task",
        data: {
          taskId: `${reportId}-backend`,
          prompt: "Analyze backend",
          duration: 10000,
          shouldFail: false,
        },
      },
      {
        name: "analyze-database",
        queueName: "agent-task",
        data: {
          taskId: `${reportId}-database`,
          prompt: "Analyze database",
          duration: 15000,
          shouldFail: false,
        },
      },
    ]
  })
}