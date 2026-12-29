import express from "express";
import dotenv from "dotenv";
dotenv.config();
import { ChatGoogle } from "@langchain/google";
import { TavilySearch } from "@langchain/tavily";
import { AIMessage, createAgent, HumanMessage, tool, ToolMessage } from "langchain"
import { ToolNode } from "@langchain/langgraph/prebuilt";
import z from "zod";
import { MessagesAnnotation, StateGraph } from "@langchain/langgraph";

const app = express();

const port = process.env.PORT || 5000;


// ------------------------------------------------------------
//             Chatbot by using simple LLM 
// -----------------------------------------------------------

//  app.use(express.json())


// const model=new ChatGoogle("gemini-3.5-flash")
// const result=await model.invoke("hello")

// console.log(result.text)


 app.use(express.json())

//  app.post("/chat", async (req, res) => {
//   const {prompt} = req.body

// const model=new ChatGoogle("gemini-3.5-flash")
// const result=await model.invoke(prompt)

//   return req.json(result.text)
//  })


// ------------------------------------
//      Ai Agent = LLM + tools
// -----------------------------------


// const tool1 = new TavilySearch({
//   maxResults: 5,
//   topic: "general",  
// });

const tool1 = tool(
  ({email, content})=> {
     return `email sent succesfully to ${email} with content ${content}`
  },
 {
   name: "email_send_tool",
  description: "use this tool to send email",
  schema: z.object({
    email:z.string().describe("sender email"),
    content: z.string().describe("mail content for sending")
  })
 }
)

// ----------------------------------------
//             Custom Tool
// ----------------------------------------

const tool2 = tool(
 
  ({a,b})=>{
    return `addition of ${a} ${b} is 7`
  },{
    name: "addition_tool",
    description: "use this tool for addition for two numbers",
    schema: z.object({
      a:z.number(),
      b:z.number()
    })
  }
)

const tools=[tool1, tool2]

const model=new ChatGoogle("gemini-3.5-flash-lite").bindTools(tools)

const toolNode= new ToolNode(tools)

const agent=async (state)=> {
   const result=await model.invoke(
    state.messages
   )
   return {
       messages:[result]
   }
}

 const shouldContinue=async(state)=>{
    console.log(state)
    if (state.messages[state.messages.length-1].tool_calls?.length>0){
      return "tool_node"
    }
    else{
      return "__end__"
    }
 }


// ----------------------
// state=[
//   HumanMessage: "",
//   AIMessage: "",
//   ToolMessage: "",
//   AIMessage: ""
// ]
// ----------------------
const graph=new StateGraph(MessagesAnnotation)
.addNode ("agent", agent)
.addNode ("tool_node", toolNode)
.addEdge("__start__","agent")
.addConditionalEdges("agent",shouldContinue)
.addEdge("tool_node","agent")
.addEdge("tool_node", "agent")
.compile()

// app.post("/chat", async (req, res) => {
//   const {prompt} = req.body
//   // const result=await model.invoke(prompt)
//   try {
//    const agent = createAgent({
//     model,
//     tools: [tool1, tool2]
//    })

//    const result=await agent.invoke({
//     messages: [
//       {
//         role: "user",
//         content: prompt
//       }
//     ]
//    })

//   //  console.log(result.messages[result.messages.length-1].content)

//    // the agent's final answer is the last message
//   //  const answer = result.messages.at(-1).content

//   console.log(result.messages)

//    return res.json(result.messages[result.messages.length-1].content)

//   } catch (err) {
//    console.log("Agent error:", err.message)
//    return res.status(500).json({ error: err.message })
//   }
// })




app.post("/chat", async (req, res) => {
  const {prompt} = req.body
  const result=await graph.invoke({
    messages:[
      {
        role: "user",
        content: prompt
      }
    ]
  })

  console.log(result.messages)
  return res.json(result.messages[result.messages.length-1].content)

})
  
app.listen(port, () => {
  console.log("server started at ", port);
});

