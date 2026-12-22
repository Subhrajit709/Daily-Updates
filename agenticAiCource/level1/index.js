import express from "express"
import dotenv from "dotenv"
dotenv.config()
import { GoogleGenAI } from "@google/genai";

const app=express()

const port=process.env.PORT || 5000

  const ai = new GoogleGenAI({
    apiKey:process.env.GEMINI_API_KEY
  });

const main=async ()=> {
    try {
        const responseStream=await ai.models.generateContentStream({
            model: "gemini-3.8-flash",
            contents: "what is node.js?"
        })

        for await (const chunk of responseStream) {
            console.log(chunk.text)
        }

    } catch (err) {
        console.log("API error:", err.message);
    }
}
main()

app.listen(port,()=>{
    console.log("server started at ",port)
})