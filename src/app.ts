
import express, { Request, Response } from "express"



import notFound from "./app/middlewares/notFound"





const app = express()



app.use(express.json())
app.set("trust proxy", 1) 
app.use(express.urlencoded({ extended: true })) 



app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
        message: "Welcome To ors App"
    })
})




app.use(notFound)



export default app