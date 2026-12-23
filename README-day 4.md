----------------------------------------------------------
# Date : 22/12/26
----------------------------------------------------------

# Day 4 – State & Caching + Agentic AI (Level 1)

Today I covered two things: the theory of state and caching on the web, and Level 1 of the Agentic AI course (AI and LLM basics). I also wrote my first small Node.js program that calls an LLM.

## 1. State and Caching (Theory)

### State
- **State** is the data an app remembers at a given moment, like who is logged in, what's in the cart, or which tab is open.
- **HTTP is stateless.** The server doesn't remember the previous request on its own, so every request has to carry what the server needs (cookies, tokens, headers).
- **Client state vs server state:**
  - Client state lives in the browser: UI state, form inputs, local storage, session storage.
  - Server state lives on the backend: database records, sessions. The frontend only holds a copy of it, and that copy can go out of date.
- **Stateful vs stateless servers:** a stateful server keeps session data in memory. A stateless one (for example with JWT) keeps nothing between requests, which makes it easier to scale across multiple servers.

### Caching
- **Caching** means keeping a copy of data closer to where it's needed so you don't fetch or compute it again. It's faster and reduces load on the server.
- **Where caching happens:**
  - Browser cache: stores files like images, CSS and JS.
  - CDN: stores copies of content on servers near the user.
  - Server-side cache: for example Redis or in-memory, holding results of heavy DB queries.
  - Database cache: query caches and indexes kept in memory.
- **HTTP cache headers:**
  - `Cache-Control` (`max-age`, `no-cache`, `no-store`, `public`, `private`) decides how long and where something can be cached.
  - `ETag` / `If-None-Match` and `Last-Modified` / `If-Modified-Since` let the browser check whether its copy is still valid. If nothing changed, the server answers `304 Not Modified` without sending the body again (this connects back to the status codes from Day 1).
- **Cache hit / miss:** a hit means the data was found in the cache. A miss means it has to be fetched from the source.
- **Cache invalidation:** the hard part is knowing when cached data is stale. Common approaches are TTL (expire after some time), clearing the cache when data changes, and versioned file names like `app.3f2a.js`.
- **Common strategies:**
  - Cache-aside: check the cache first, and on a miss load from the DB and store it.
  - Write-through: write to the cache and DB together.
  - Write-back: write to the cache first and save to the DB later.
- **Eviction:** when the cache is full, old entries are removed, usually LRU (least recently used).

## 2. Agentic AI Course – Level 1: AI and LLM Basics

**Source:** [Complete Agentic AI Course From Scratch | JavaScript, LLMs, LangChain, LangGraph, RAG & MCP](https://www.youtube.com/watch?v=eynUbHweaQM)

Course roadmap:

![Agentic AI course roadmap](agenticAiCourse/images/course-roadmap.png)

| Level | Topic | Status |
|-------|-------|--------|
| 1 | AI and LLM Basics: AI, Generative AI, LLM, LangChain | ✅ Done today |
| 2 | AI Agents: Agent, Tools, LangGraph | ⏳ Pending |
| 3 | Memory & Human in the Loop | ⏳ Pending |
| 4 | RAG: Embeddings, Vector DB, RAG Agent | ⏳ Pending |
| 5 | MCP: Host, Client, Server | ⏳ Pending |
| – | Final Project | ⏳ Pending |

**Level 1 is done, 4 levels and the project are left.**

### What I learned
- **AI:** machines doing tasks that normally need human thinking.
- **Generative AI:** a type of AI that creates new content (text, images, code) instead of only classifying or predicting.
- **LLM (Large Language Model):** a model trained on a huge amount of text that predicts the next token. ChatGPT, Gemini and Claude are examples.
  - Tokens, the context window, and how a prompt goes in and a response comes out.
  - **Streaming:** the response can be sent in chunks as it's generated instead of waiting for the full answer.
- **LangChain:** a framework that makes it easier to connect LLMs with prompts, tools and data. It will be used more in the next levels.

### What I built
Code: [`agenticAiCourse/level1/index.js`](agenticAiCourse/level1/index.js)

- Set up a Node.js + Express project (ES modules, `nodemon` for dev).
- Stored the API key in a `.env` file with `dotenv` (`.env` is in `.gitignore`, so the key is not pushed).
- Used the `@google/genai` SDK to send a prompt ("what is node.js?") to a Gemini model.
- Used `generateContentStream` to print the answer chunk by chunk as it streams in.

To run it:
```bash
cd agenticAiCourse/level1
npm install
# create a .env file with GEMINI_API_KEY=your_key
npm run dev
```

## Next
- Start Level 2: AI Agents, Tools and LangGraph.

**Status:** Completed – Day 4
