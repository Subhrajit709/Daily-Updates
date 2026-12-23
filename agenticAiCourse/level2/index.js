import express from "express";
import dotenv from "dotenv";
dotenv.config();
import { ChatGoogle } from "@langchain/google";

const app = express();

const port = process.env.PORT || 5000;


app.use(express.json())

const model=new ChatGoogle("gemini-3.5-flash")

const result=await model.invoke("hello")

console.log(result.text)

app.listen(port, () => {
  console.log("server started at ", port);
});
