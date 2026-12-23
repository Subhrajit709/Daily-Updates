----------------------------------------------------------
# Date : 23/12/26
----------------------------------------------------------

# Day 5 – Chatbot, LangChain and AI Agents

Today I continued the Agentic AI course. I turned yesterday's Gemini script into a chatbot API, tested it in Thunder Client, moved it over to LangChain, and then started Level 2 on AI agents.

**Source:** [Complete Agentic AI Course From Scratch | JavaScript, LLMs, LangChain, LangGraph, RAG & MCP](https://www.youtube.com/watch?v=eynUbHweaQM)

| Level | Topic | Status |
|-------|-------|--------|
| 1 | AI and LLM Basics: AI, Generative AI, LLM, LangChain | ✅ Done |
| 2 | AI Agents: Agent, Tools, LangGraph | 🔄 In progress (started today) |
| 3 | Memory & Human in the Loop | ⏳ Pending |
| 4 | RAG: Embeddings, Vector DB, RAG Agent | ⏳ Pending |
| 5 | MCP: Host, Client, Server | ⏳ Pending |
| – | Final Project | ⏳ Pending |

## 1. Built a Chatbot

Code: [`agenticAiCourse/level1/index.js`](agenticAiCourse/level1/index.js)

- Tried both ways of getting a response from Gemini:
  - `generateContent()` waits and gives the full answer at once.
  - `generateContentStream()` gives the answer in chunks as it's generated.
- Made a `POST /chat` route in Express. It takes a `prompt` from the request body, sends it to the model and returns the answer as JSON.
- Added `express.json()` so the server can read the JSON body.

## 2. Tested it in Thunder Client

- Sent `POST` requests to `http://localhost:8000/chat` with a body like:
  ```json
  { "prompt": "what is node.js?" }
  ```
- Checked that the response comes back from the model and the route works.

## 3. LangChain

- Learned what LangChain does: it gives one common way to work with different LLM providers. So I can switch from Gemini to Groq by changing the model class, without rewriting the rest of the code.
- Learned the message roles:
  - **system** sets how the model should behave.
  - **human** is the user's message.
- `invoke()` sends the messages to the model and returns the reply.

## 4. LangChain Implementation

Rewrote the `/chat` route using LangChain with Groq:

```js
const ai = new ChatGroq({
  model: "openai/gpt-oss-120b",
  temperature: 0.7,
});

const result = await ai.invoke([
  { role: "system", content: "your are jarvis and my assistant" },
  { role: "human", content: prompt },
]);
```

- `temperature` controls how random or creative the answer is (lower means more focused).
- The system message gives the bot a role, in this case "Jarvis".

## 5. Providers, API Keys and Packages

Went through the LangChain docs, got API keys, picked chat models and installed the packages:
- Google: https://docs.langchain.com/oss/javascript/integrations/providers/google
- Groq: https://docs.langchain.com/oss/python/integrations/chat/groq

Packages installed: `@langchain/core`, `@langchain/google`, `@langchain/groq`.
The API keys are kept in `.env` and are not pushed to GitHub.

## 6. AI Agents (Level 2)

- A normal LLM call just answers a question. An **AI agent** can decide what steps to take and use **tools** (functions, APIs and so on) to finish a task.
- Learned about LangChain's `createAgent()`, which creates an agent from a model and a list of tools.

## 7. Level 2 Setup

Code: [`agenticAiCourse/level2/index.js`](agenticAiCourse/level2/index.js)

- Created a new `level2` folder for this level.
- Set up the model with `ChatGoogle` (`gemini-3.5-flash`) and tested it with a simple `invoke("hello")`.
- Working on building the agent here next.

## Other
- Renamed the course folder from `agenticAiCource` to `agenticAiCourse` (fixed the spelling) and updated the Day 4 links.

## Next
- Finish the agent in Level 2 and add tools to it.
- Then learn LangGraph.

**Status:** Completed – Day 5
