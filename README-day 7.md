----------------------------------------------------------
# Date : 29/12/26
----------------------------------------------------------

# Day 7 – Level 3: Memory and Human in the Loop

Today I started Level 3 of the Agentic AI course. I gave the agent from Level 2 **memory** (first in RAM, then saved in **MongoDB**) so it remembers the conversation, and then built a **human-in-the-loop** flow where the agent stops and asks for my approval before doing anything sensitive, like sending an email.

**Source:** [Complete Agentic AI Course From Scratch | JavaScript, LLMs, LangChain, LangGraph, RAG & MCP](https://www.youtube.com/watch?v=eynUbHweaQM)

Code: [`agenticAiCourse/level3/index.js`](agenticAiCourse/level3/index.js)

| Level | Topic | Status |
|-------|-------|--------|
| 1 | AI and LLM Basics: AI, Generative AI, LLM, LangChain | ✅ Done |
| 2 | AI Agents: Agent, Tools, LangGraph | ✅ Done |
| 3 | Memory & Human in the Loop | 🔄 In progress (memory + human approval done) |
| 4 | RAG: Embeddings, Vector DB, RAG Agent | ⏳ Pending |
| 5 | MCP: Host, Client, Server | ⏳ Pending |
| – | Final Project | ⏳ Pending |

## 1. Why an Agent Needs Memory

The Level 2 agent forgets everything after each request. If I say "my name is Subhrajit" and then ask "what's my name?", it has no idea, because every `/chat` call starts with an empty message list.

To fix this, LangGraph has **checkpointers**. A checkpointer saves the graph's state (all the messages) after every step, and loads it again on the next call. So the agent sees the full conversation history.

## 2. Short-Term Memory with `thread_id`

Memory is stored per **thread**. A thread is one conversation, and you pick it with `thread_id`:

```js
const result = await graph.invoke(
  { messages: [{ role: "user", content: prompt }] },
  { configurable: { thread_id: "user-123" } }
);
```

- Same `thread_id` means the agent remembers the earlier messages.
- A different `thread_id` (like `"user-5"`) starts a fresh conversation with no history.
- That's how one server can handle many users without mixing up their chats.

The checkpointer is plugged in when compiling the graph:

```js
.compile({ checkpointer: checkPointer })
```

## 3. MemorySaver vs MongoDB

### `MemorySaver` (in RAM)
I started with `new MemorySaver()`. It works, but everything is kept in the server's memory, so **all conversations are lost when the server restarts**. It's fine for testing only.

### `MongoDBSaver` (saved in a database)
Then I switched to MongoDB so the memory is permanent:

```js
import { MongoClient } from "mongodb";
import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";

const client = new MongoClient(process.env.MONGODB_URI);
const checkPointer = new MongoDBSaver({ client });
```

- The checkpoints (state of every thread) are stored as documents in MongoDB.
- Now even after restarting the server, the agent still remembers each thread's conversation.
- The MongoDB connection string is in `.env` (`MONGODB_URI`), not in the code.

I tested this with the same agent and tools from Level 2 (email tool + addition tool), now with memory added.

## 4. Human in the Loop (HITL)

Some actions shouldn't happen without a person checking first: sending an email, deleting a file, making a payment. **Human in the loop** means the agent **pauses** before such an action and waits for a human to say yes or no.

### Custom state
For this graph I made my own state with `StateSchema` and zod, instead of just a messages list:

```js
const customState = new StateSchema({
  prompt: z.string(),
  aiResponse: z.string().optional(),
  approvalRequired: z.boolean().optional(),
  approved: z.boolean().optional(),
  result: z.string().optional(),
});
```

### Nodes
- **`agent`:** sends the prompt to the model (Groq, `openai/gpt-oss-120b`) with a system prompt asking it to reply **only in JSON**:
  ```json
  { "response": "...", "approvalRequired": true }
  ```
  `approvalRequired` is `true` for sensitive actions (email, delete) and `false` for normal questions and greetings. I also strip the `` ```json `` wrapper if the model adds one, before `JSON.parse`.
- **`approval`:** calls `interrupt()`. This **stops the graph** and sends a message back asking "Do you approve this action?". The graph's state is saved by the checkpointer while it waits.
- **`action`:** runs after the human answers. If approved, it does the action; if not, it returns "action rejected by human".

### Graph

```js
const graph = new StateGraph(customState)
  .addNode("agent", agent)
  .addNode("approval", approvalNode)
  .addNode("action", actionNode)
  .addEdge("__start__", "agent")
  .addConditionalEdges("agent", shouldContinue) // approvalRequired ? "approval" : "__end__"
  .addEdge("approval", "action")
  .addEdge("action", "__end__")
  .compile({ checkpointer: checkPointer });
```

```
__start__ -> agent -> approvalRequired?
                        no  -> __end__        (normal answer)
                        yes -> approval (PAUSE, wait for human)
                                 -> action -> __end__
```

## 5. Two APIs: `/chat` and `/chat/resume`

**`POST /chat`**
- Creates a new `threadId` for each conversation with `randomUUID()`.
- Runs the graph.
- If the graph paused at `interrupt()` (`result.__interrupt__` has a value), it returns:
  ```json
  { "threadId": "...", "status": "waiting_for_approval", "message": "Do you approve this action?", ... }
  ```
- Otherwise it returns the normal answer with `status: "completed"`.

**`POST /chat/resume`**
- Takes `{ threadId, answer }`, where answer is `"yes"` or `"no"`.
- Continues the paused graph with:
  ```js
  await graph.invoke(new Command({ resume: answer }), {
    configurable: { thread_id: threadId },
  });
  ```
- Whatever is passed in `resume` becomes the return value of `interrupt()` inside the approval node. That's how the human's answer gets into the graph.

This only works because of the checkpointer: the paused state is saved under the `threadId`, so the second request can pick up exactly where the first one stopped.

Both routes have `try/catch` and return a `500` with the error message if something fails.

### How to test it (Thunder Client)
1. `POST /chat` with `{ "prompt": "hi" }` gives a normal reply with `status: "completed"`.
2. `POST /chat` with `{ "prompt": "send an email to my manager" }` gives `status: "waiting_for_approval"` and a `threadId`.
3. `POST /chat/resume` with that `threadId` and `"answer": "yes"` gives "action approved", and `"no"` gives "action rejected by human".

## 6. Packages Installed (Level 3)

- `@langchain/langgraph`: `StateGraph`, `StateSchema`, `MemorySaver`, `interrupt`, `Command`
- `@langchain/langgraph-checkpoint-mongodb`: saves graph checkpoints in MongoDB
- `mongodb`: MongoDB driver
- `zod`: the custom state schema
- `@langchain/groq`, `@langchain/google`: chat models

## Key Takeaways
- An agent has no memory by default. A **checkpointer** saves its state after every step.
- `thread_id` separates conversations, so each user gets their own memory.
- `MemorySaver` is only for testing. A database (MongoDB) keeps memory after restarts.
- `interrupt()` pauses the graph, and `Command({ resume })` continues it with the human's answer. This is how you keep a human in control of risky actions.

## Next
- Long-term memory (remembering things about the user across different threads).
- Make the approved action actually run a real tool (e.g. the email tool) instead of just returning a message.
- Then Level 4: RAG.

**Status:** Completed – Day 7
