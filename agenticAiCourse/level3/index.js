import express from "express";
import dotenv from "dotenv";
dotenv.config();
import { ChatGoogle } from "@langchain/google";
import { tool } from "langchain"
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb"
import z from "zod";
import { ChatGroq } from "@langchain/groq"
import { MessagesAnnotation, StateGraph, MemorySaver, StateSchema, interrupt, Command } from "@langchain/langgraph";
import { MongoClient } from "mongodb";
import { randomUUID } from "node:crypto"

const app = express();

const port = process.env.PORT || 5000;


 app.use(express.json())

//  const checkPointer= new MemorySaver

const client=new MongoClient(process.env.MONGODB_URI)

const checkPointer=new MongoDBSaver({client})


// ----------------------------------------------------------------
//      PART 1: MEMORY AGENT (LLM + tools + MongoDB memory)
//      Kept for reference. Uncomment this part (and comment out
//      Part 2) to run it again.
// ----------------------------------------------------------------

// const tool1 = tool(
//   ({email, content})=> {
//      return `email sent succesfully to ${email} with content ${content}`
//   },
//  {
//    name: "email_send_tool",
//   description: "use this tool to send email",
//   schema: z.object({
//     email:z.string().describe("sender email"),
//     content: z.string().describe("mail content for sending")
//   })
//  }
// )

// // ----------------------------------------
// //             Custom Tool
// // ----------------------------------------

// const tool2 = tool(
//   ({a,b})=>{
//     return `addition of ${a} ${b} is 7`
//   },{
//     name: "addition_tool",
//     description: "use this tool for addition for two numbers",
//     schema: z.object({
//       a:z.number(),
//       b:z.number()
//     })
//   }
// )

// const tools=[tool1, tool2]

// const model=new ChatGoogle("gemini-3.5-flash-lite").bindTools(tools)

// const toolNode= new ToolNode(tools)

// const agent=async (state)=> {
//    const result=await model.invoke(
//     state.messages
//    )
//    return {
//        messages:[result]
//    }
// }

//  const shouldContinue=async(state)=>{
//     console.log(state)
//     if (state.messages[state.messages.length-1].tool_calls?.length>0){
//       return "tool_node"
//     }
//     else{
//       return "__end__"
//     }
//  }

// // ----------------------
// // state=[
// //   HumanMessage: "",
// //   AIMessage: "",
// //   ToolMessage: "",
// //   AIMessage: ""
// // ]
// // ----------------------
// const graph=new StateGraph(MessagesAnnotation)
// .addNode ("agent", agent)
// .addNode ("tool_node", toolNode)
// .addEdge("__start__","agent")
// .addConditionalEdges("agent",shouldContinue)
// .addEdge("tool_node","agent")
// .compile({ checkpointer: checkPointer })

// app.post("/chat", async (req, res) => {
//   const {prompt} = req.body
//   const result=await graph.invoke(
//   {
//     messages:[
//       {
//         role: "user",
//         content: prompt
//       }
//     ]
//   },
//  {
//       configurable: {thread_id: "user-123"}
//       // configurable: {thread_id: "user-5"} ---- is different thread id.
//   }
// )
//   console.log(result.messages)
//   return res.json(result.messages[result.messages.length-1].content)
// })


// ----------------------------------------------------------------
//      PART 2: HUMAN IN THE LOOP (approval before sensitive actions)
//
//      Flow:
//      POST /chat         -> AI answers. If the request is sensitive
//                            (send email, delete file...), the graph
//                            PAUSES and asks for approval.
//      POST /chat/resume  -> human sends "yes" / "no" with the
//                            threadId, and the graph continues.
// ----------------------------------------------------------------

const customState= new StateSchema({
  prompt:z.string(),
  aiResponse:z.string().optional(),
  approvalRequired: z.boolean().optional(),
  approved: z.boolean().optional(),
  result:z.string().optional()
})


const model=new ChatGroq({
  model:"openai/gpt-oss-120b"
})

const agent=async (state)=>{
 const result=await model.invoke([
  {
    role: "system",
    content: `You are a helpful assistant.

    If the user is greeting or asking a normal question, respond normally and set approvalRequired to false.

    If the request needs a sensitive external action, such as sending an email or deleting a file, set approvalRequired to true.

    Return ONLY JSON, with no extra text:
    {
      "response": "your response",
      "approvalRequired": true or false
    }`
  },
  {
    role:"user",
    content:state.prompt
  }
 ])

 // remove ```json ... ``` if the model wraps its answer in a code block
 const text = String(result.content).replace(/```json|```/g, "").trim()
 const parsed=JSON.parse(text)

 return{
   aiResponse:parsed.response,
   approvalRequired:parsed.approvalRequired
 }
}


const approvalNode=async (state) => {
   // the graph stops here and waits until /chat/resume sends an answer
   const answer=interrupt({
    message: "Do you approve this action?",
    prompt: state.prompt,
    aiResponse: state.aiResponse
   })
   return{
    approved:String(answer).trim().toLowerCase()==="yes"
   }
}

const actionNode=async (state) => {
  if (state.approved){
    return {
      result: `action approved: ${state.aiResponse}`
    }
  }
  return{
    result: "action rejected by human"
  }
}

const shouldContinue=async (state) => {
  if(state.approvalRequired){
    return "approval"
  }
  return "__end__"
}

const graph=new StateGraph(customState)
.addNode("agent", agent)
.addNode("approval", approvalNode)
.addNode("action", actionNode)
.addEdge("__start__", "agent")
.addConditionalEdges("agent", shouldContinue)
.addEdge("approval", "action")
.addEdge("action", "__end__")
.compile({ checkpointer: checkPointer })


app.post("/chat", async (req, res) => {
  try {
    const {prompt} = req.body
    // every new conversation gets its own id, so it can be resumed later
    const threadId = randomUUID()

    const result=await graph.invoke(
      { prompt },
      { configurable: { thread_id: threadId } }
    )

    // the graph paused at interrupt() -> ask the human for approval
    if (result.__interrupt__?.length > 0) {
      return res.json({
        threadId,
        status: "waiting_for_approval",
        ...result.__interrupt__[0].value
      })
    }

    // normal question -> no approval needed
    return res.json({
      threadId,
      status: "completed",
      response: result.aiResponse
    })
  } catch (err) {
    console.log("Chat error:", err.message)
    return res.status(500).json({ error: err.message })
  }
})


app.post("/chat/resume", async (req, res)=>{
  try {
    const {threadId, answer}=req.body

    // Command({ resume }) continues the paused graph;
    // "answer" becomes the return value of interrupt() in approvalNode
    const result=await graph.invoke(
      new Command({ resume: answer }),
      { configurable: { thread_id: threadId } }
    )

    return res.json({
      threadId,
      status: "completed",
      result: result.result
    })
  } catch (err) {
    console.log("Resume error:", err.message)
    return res.status(500).json({ error: err.message })
  }
})


app.listen(port, () => {
  console.log("server started at ", port);
});
