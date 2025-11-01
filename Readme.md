# cf_ai_sysdiagnose_bot

**AI‑powered system diagnostics on Cloudflare Workers**

Analyze Linux system performance data (vmstat, iostat) using Cloudflare Workers AI to detect bottlenecks and recommend optimizations.

---

## 🧠 Overview

An intelligent diagnostic agent that analyzes system performance logs and provides human‑readable explanations of:
- High CPU or I/O wait times
- Memory pressure and swap usage  
- Disk bottlenecks and throughput issues
- Storage device performance problems

Built on Cloudflare Workers with Workers AI (Llama) for instant, serverless analysis.

---

## 🚀 Features

- 📊 **vmstat analysis**: CPU, memory, swap, and process queue diagnostics
- 💾 **iostat analysis**: Storage device performance and I/O bottleneck detection  
- 💬 **AI explanations**: Converts technical metrics into actionable insights
- ⚙️ **Tuning recommendations**: Suggests system optimizations and commands
- 🌎 **Edge deployment**: Global distribution with Cloudflare Workers

---

## 💬 Example Usage

**Input (vmstat):**
```
 r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st
 1  0      0 26691340 189768 30876444    0    0     0     2    0    0  0  0 100  0  0
```

**AI Analysis:**
> ✅ **System Health: EXCELLENT**
> 
> - CPU is 100% idle (no CPU bottleneck)
> - 25.5 GB free memory (plenty available)  
> - No swap usage (0 KB used)
> - 1 runnable process, 0 blocked processes
> - Low disk I/O (0/2 blocks/sec)

---

## 🧩 Supported Analysis

| Tool | Input Format | Detects |
|------|-------------|---------|
| **vmstat** | `r b swpd free buff cache...` | Memory pressure, CPU load, swap usage |
| **iostat** | `avg-cpu: %user %iowait...` | Disk bottlenecks, I/O wait, device performance |
| **metrics** | Questions about system metrics | Explains iowait, load average, TPS, etc. |

---

## 🧰 Quick Start

### Prerequisites
- Node.js ≥ 18
- Cloudflare Wrangler CLI
- Cloudflare account with Workers AI

### Run Locally
```bash
git clone <repo>
cd cf_ai_sysdiagnose_bot/agents-starter
npm install
npm run dev
```

Visit http://localhost:5173

### Deploy
```bash
npm run deploy
```

---

## 📜 License

MIT License © 2025