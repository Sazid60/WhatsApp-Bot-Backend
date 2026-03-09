
import express, { Request, Response } from "express"

import cors from "cors"

import notFound from "./app/middlewares/notFound"

import { envVars } from "./app/config/env"
import { router } from "./app/routes"
import { globalErrorHandler } from "./app/middlewares/globalErrorHandler"





const app = express()


app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));
app.set("trust proxy", 1);

app.use(express.urlencoded({ extended: true }))

app.use(cors({
    origin: envVars.FRONTEND_URL,
    credentials: true
}))

app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
        message: "Welcome To My whatsapp Bot System"
    })
})

app.use("/api/v1", router)


app.use(globalErrorHandler)


app.use(notFound)



export default app