import express, { type Request, type Response } from 'express'
import router from './routes';

const app = express();

app.use(express.json());
app.get("/health", (req: Request, res: Response) => {
  res.send("OK")
});

app.use("/api/v1", router)

app.listen(process.env.PORT, () => {
  console.log(`Server is running on port ${process.env.PORT}`)
})

