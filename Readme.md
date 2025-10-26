# cf_ai_sysdiagnose_bot

**AI‑powered system diagnostics on the edge**

Analyze Linux system logs (vmstat, iostat, dmesg, perf, etc.) using Cloudflare Workers AI to detect performance issues, explain them, and recommend system tuning — all securely, serverlessly, and globally distributed.

---

## 🧠 Overview

`cf_ai_sysdiagnose_bot` is an intelligent diagnostic agent built on Cloudflare's AI platform.
It allows developers or system administrators to upload system performance logs and get real‑time, human‑readable explanations of issues like:
- High CPU or I/O wait times
- Memory pressure and cache contention
- Disk bottlenecks and throughput imbalance
- Kernel or driver warnings (dmesg)

The bot runs entirely on Cloudflare Workers, uses Workers AI (Llama 3.3) for log interpretation, and stores analysis sessions using Durable Objects or KV Storage.

---

## 🧩 Architecture

| Component | Description |
|-----------|-------------|
| Cloudflare Pages | Front‑end UI for uploading logs or pasting terminal output |
| Cloudflare Workers | Orchestrates preprocessing, AI inference, and state handling |
| Workers AI (Llama 3.3) | Performs natural‑language reasoning to summarize and suggest fixes |
| Durable Objects / KV Storage | Persists previous analyses and user sessions |
| PROMPTS.md | Contains templates used to transform raw logs into LLM prompts |

---

## 🚀 Features

- 📊 **Multi‑log support**: Works with vmstat, iostat, dmesg, perf, and others
- 💬 **AI explanations**: Turns low‑level metrics into human‑friendly insights
- ⚙️ **Tuning suggestions**: Recommends sysctl or kernel parameter changes
- 🔁 **Session memory**: Saves past logs and responses for re‑analysis
- 🌎 **Edge‑native**: Deployed globally with minimal latency using Cloudflare Workers

---

## 🧱 Project Structure

```
cf_ai_sysdiagnose_bot/
│
├── src/
│   ├── index.ts               # Main Worker logic (routing, API)
│   ├── log_parser.ts          # Lightweight parser for log text
│   ├── ai_prompt.ts           # Prompt generation & LLM orchestration
│   ├── durable_state.ts       # Session persistence logic
│
├── frontend/
│   ├── index.html             # Simple upload & chat interface
│   ├── script.js              # Sends logs to backend & displays results
│
├── PROMPTS.md                 # Prompt templates for LLM
├── README.md                  # This file
├── wrangler.toml              # Cloudflare configuration
└── package.json
```

---

## 🧰 Setup Instructions

### 1️⃣ Prerequisites
- Node.js ≥ 18
- Cloudflare Wrangler CLI (`npm install -g wrangler`)
- Cloudflare account with Workers AI enabled

### 2️⃣ Clone & Install

```bash
git clone https://github.com/<your‑username>/cf_ai_sysdiagnose_bot.git
cd cf_ai_sysdiagnose_bot
npm install
```

### 3️⃣ Configure Wrangler

Edit `wrangler.toml`:

```toml
name = "cf_ai_sysdiagnose_bot"
main = "src/index.ts"
compatibility_date = "2025-10-26"
```

### 4️⃣ Run Locally

```bash
wrangler dev
```

Visit http://localhost:8787

### 5️⃣ Deploy

```bash
wrangler deploy
```

---

## 💬 Example Usage

**User Input:**

```bash
$ vmstat 2 5
procs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----
 r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st
 1  0      0  80000  12000 180000    0    0    10    20  100  200 10  5 80  5  0
...
```

**LLM Output:**

> CPU utilization appears healthy overall (80% idle). 
> However, consistent I/O wait (5%) and high context switches suggest disk contention. 
> Consider checking I/O scheduler or moving temporary files to faster storage (e.g., tmpfs).

---

## 🧩 Prompt Template Example

`PROMPTS.md` excerpt:

```
You are a Linux performance engineer.
Analyze the following [LOG_TYPE] output and summarize key bottlenecks.
If relevant, suggest kernel or sysctl tuning.
Log data:
{{LOG_CONTENT}}
```

---

## 🧠 Future Extensions

- Automatic log‑type detection
- Support for container resource logs (docker stats, cgroup metrics)
- Integration with Cloudflare AI Agents API for multi‑step reasoning
- Heatmap visualization of performance metrics

---

## 📜 License

MIT License © 2025 Sina Ahmadi