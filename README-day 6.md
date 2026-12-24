----------------------------------------------------------
# Date : 24/12/26
----------------------------------------------------------

# Day 6 – AI Agents: Tools, createAgent() and LangGraph

Today was all Level 2 of the Agentic AI course. I started from a plain LLM chatbot and moved step by step to a real agent: first with LangChain's `createAgent()`, then by building the agent loop myself in **LangGraph** so I can see exactly what happens inside.

**Source:** [Complete Agentic AI Course From Scratch | JavaScript, LLMs, LangChain, LangGraph, RAG & MCP](https://www.youtube.com/watch?v=eynUbHweaQM)

Code: [`agenticAiCourse/level2/index.js`](agenticAiCourse/level2/index.js)

| Level | Topic | Status |
|-------|-------|--------|
| 1 | AI and LLM Basics: AI, Generative AI, LLM, LangChain | ✅ Done |
| 2 | AI Agents: Agent, Tools, LangGraph | 🔄 In progress (tools, createAgent and LangGraph agent loop done) |
| 3 | Memory & Human in the Loop | ⏳ Pending |
| 4 | RAG: Embeddings, Vector DB, RAG Agent | ⏳ Pending |
| 5 | MCP: Host, Client, Server | ⏳ Pending |
| – | Final Project | ⏳ Pending |

## 1. Chatbot Using a Simple LLM

First I made a basic `POST /chat` route in the Level 2 project with LangChain's `ChatGoogle` (Gemini). It takes a `prompt`, calls `model.invoke(prompt)` and returns the answer.

This works, but the model can only answer from what it already knows. It can't search the web, send an email or do anything outside itself. That's the limit agents solve.

## 2. AI Agent = LLM + Tools

- **Plain LLM:** prompt in, answer out.
- **Agent:** an LLM that can also use **tools**. It reads the question, decides whether it needs a tool, calls it, looks at the result and then gives the final answer. It can repeat this loop more than once if needed.

The LLM never runs the tool itself. It only replies with a **tool call** (the tool's name plus arguments), and our code runs the tool and sends the result back.

## 3. Tools

### Ready-made tool: Tavily web search
Tried `TavilySearch` from `@langchain/tavily`, which lets the agent search the internet:

```js
const tool1 = new TavilySearch({ maxResults: 5, topic: "general" });
```

### Custom tools with `tool()` and `zod`
Then I learned how to write my own tools. A tool has three parts:
1. **A function:** what the tool actually does.
2. **A name and description:** the model reads these to decide when to use the tool, so the description matters a lot.
3. **A schema (zod):** describes the inputs, so the model knows what arguments to send and they get validated.

I made two test tools:

```js
const tool1 = tool(
  ({ email, content }) => `email sent succesfully to ${email} with content ${content}`,
  {
    name: "email_send_tool",
    description: "use this tool to send email",
    schema: z.object({
      email: z.string().describe("sender email"),
      content: z.string().describe("mail content for sending"),
    }),
  }
);
```

- **`email_send_tool`** pretends to send an email (it returns a message instead of actually sending), just to check that the agent picks the right tool and fills in the email and content from my prompt.
- **`addition_tool`** takes two numbers `a` and `b`. It's a test tool to see the agent call a tool with number inputs.

## 4. Agent with `createAgent()`

The quick way: LangChain's `createAgent()` builds the whole agent from a model and a list of tools:

```js
const agent = createAgent({ model, tools: [tool1, tool2] });
const result = await agent.invoke({
  messages: [{ role: "user", content: prompt }],
});
```

- The result has the whole conversation in `result.messages`, and the last message is the final answer.
- Added `try/catch` so the route returns a `500` with the error instead of crashing.

## 5. Building the Agent Myself with LangGraph

`createAgent()` hides the loop, so I rebuilt it by hand with **LangGraph** to understand how an agent actually works.

### State
The state is just the list of messages, and it grows as the agent works:

```
HumanMessage  ->  "send an email to ..."
AIMessage     ->  (tool call: email_send_tool)
ToolMessage   ->  "email sent succesfully ..."
AIMessage     ->  final answer
```

`MessagesAnnotation` gives this ready-made messages state.

### Nodes and edges

```js
const model = new ChatGoogle("gemini-3.5-flash-lite").bindTools(tools);
const toolNode = new ToolNode(tools);

const graph = new StateGraph(MessagesAnnotation)
  .addNode("agent", agent)
  .addNode("tool_node", toolNode)
  .addEdge("__start__", "agent")
  .addConditionalEdges("agent", shouldContinue)
  .addEdge("tool_node", "agent")
  .compile();
```

- **`bindTools(tools)`** tells the model which tools it's allowed to call.
- **`agent` node:** sends all messages so far to the model and adds its reply to the state.
- **`tool_node` (`ToolNode`):** runs whatever tool the model asked for and adds the result as a `ToolMessage`.
- **`shouldContinue` (conditional edge):** checks the last message. If it has `tool_calls`, go to `tool_node`, otherwise go to `__end__`.
- **`tool_node -> agent`:** after a tool runs, go back to the model so it can use the result. This is what makes the loop.

Flow:

```
__start__ -> agent -> (tool call?) -> yes -> tool_node -> agent -> ... 
                                    -> no  -> __end__
```

### Connected to the API
The `/chat` route now runs the graph:

```js
const result = await graph.invoke({
  messages: [{ role: "user", content: prompt }],
});
return res.json(result.messages[result.messages.length - 1].content);
```

I logged `state` and `result.messages` in the console to watch each step (human message, tool call, tool result, final answer).

## 6. Packages Installed

- `langchain`: `createAgent()`, `tool()` and the message types
- `@langchain/langgraph`: `StateGraph`, `MessagesAnnotation`, `ToolNode`
- `@langchain/tavily`: the web search tool
- `zod`: the tool input schemas

## Key Takeaways
- An agent is just an LLM in a loop with tools. The model decides, the code executes.
- Good tool names, descriptions and schemas are what make the model use tools correctly.
- `createAgent()` is quick, and LangGraph gives full control over every step.

## Next
- Make the test tools do real work (real addition, a real email or API call).
- Connect Tavily search with an API key.
- Continue Level 2 and then move to Level 3 (Memory & Human in the Loop).

**Status:** Completed – Day 6
