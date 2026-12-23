import express from "express";
import dotenv from "dotenv";
dotenv.config();
import { GoogleGenAI } from "@google/genai";
import { ChatGoogle } from "@langchain/google";
import { ChatGroq } from "@langchain/groq"

const app = express();

const port = process.env.PORT || 5000;

//   const ai = new GoogleGenAI({
//     apiKey:process.env.GEMINI_API_KEY
//   });

app.use(express.json())

//   -----------------------------------------------------
//                     STREAMING RESPONSE
// -------------------------------------------------------------

// const main=async ()=> {
//     try {
//         const responseStream=await ai.models.generateContentStream({
//             model: "gemini-3.8-flash",
//             contents: "what is node.js?"
//         })

//         for await (const chunk of responseStream) {
//             console.log(chunk.text)
//         }

//     } catch (err) {
//         console.log("API error:", err.message);
//     }
// }
// main()
// ---------------------------------
//        BY DEFAULT...
// ----------------------------
// const main=async ()=> {
//     try {
//         const response=await ai.models.generateContent({
//             model: "gemini-3.8-flash",
//             contents: "what is node.js?"
//         })

//         console.log(response.text);

//     } catch (err) {
//         console.log("API error:", err.message);
//     }
// }
// main()

//   const ai = new GoogleGenAI({
//     apiKey:process.env.GEMINI_API_KEY
//   });
// -------------------------------------------
//          CHATBOT BUILDING :
// --------------------------------------

// app.post("/chat",async (req,res)=>{
//     const {prompt}=req.body
//     const result=await ai.models.generateContent({
//         model: "gemini-3.8-flash",
//         contents: prompt
//     })
//      return res.json(result.text)
// })

// -----------------------------------------------------
//         LangChain Implemantation    
// -----------------------------------------------------


app.post("/chat",async (req,res)=>{
    const {prompt}=req.body
  const ai = new ChatGroq({
     model: "openai/gpt-oss-120b",
    temperature:0.7,
    // maxOutputTokens:1000
  });
    const result=await ai.invoke([
      {
        role:"system",
        content: "your are jarvis and my assistant"
      },
      {
        role:"human",
        content: prompt
      }
    ])

    return res.json(result.content)
})


app.listen(port, () => {
  console.log("server started at ", port);
});
