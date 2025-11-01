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
- Storage device performance analysis
- Kernel or driver warnings (dmesg)

The bot runs entirely on Cloudflare Workers, uses Workers AI (Llama) for log interpretation, and provides instant analysis of system performance data.

---

## 🚀 Features

- 📊 **Multi‑log support**: Works with vmstat, iostat, dmesg, perf, and others
- 🔍 **vmstat analysis**: CPU, memory, swap, and process queue analysis
- 💾 **iostat analysis**: Storage device performance, I/O throughput, and bottleneck detection
- 💬 **AI explanations**: Turns low‑level metrics into human‑friendly insights
- ⚙️ **Tuning suggestions**: Recommends sysctl, I/O scheduler, or kernel parameter changes
- 🌎 **Edge‑native**: Deployed globally with minimal latency using Cloudflare Workers

---

## 💬 Example Usage

**vmstat Analysis:**
```bash
$ vmstat 2 5
procs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----
 r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st
 1  0      0  80000  12000 180000    0    0    10    20  100  200 10  5 80  5  0
```

**iostat Analysis:**
```bash
$ iostat 1 3
avg-cpu:  %user   %nice %system %iowait  %steal   %idle
           0.15    0.00    0.09    15.10    0.00   84.66

Device             tps    kB_read/s    kB_wrtn/s    kB_read    kB_wrtn
vda               25.19      512.47      1024.41    5803789  353609615
```

**AI Analysis Output:**
> 🔴 **High I/O Wait (15.1%)** - Disk bottleneck detected
> 
> Your system is spending significant time waiting for disk operations. The vda device shows high activity (25 TPS, 1MB/s writes).
> 
> **Recommendations:**
> - Check disk utilization with `iostat -x 1`
> - Consider SSD upgrade or RAID configuration  
> - Tune I/O scheduler: `echo mq-deadline > /sys/block/vda/queue/scheduler`

---

## 🧩 Supported Tools

| Tool | Description | Triggers |
|------|-------------|----------|
| `analyzeVmstat` | Analyzes virtual memory statistics | Text containing "procs", "memory", "r b swpd free" |
| `analyzeIostat` | Analyzes I/O and CPU statistics | Text containing "avg-cpu", "Device", "tps", "kB_read/s" |
| `explainMetric` | Explains system performance metrics | Questions about iowait, TPS, load average, etc. |

---

## 🧰 Setup Instructions

### 1️⃣ Prerequisites
- Node.js ≥ 18
- Cloudflare Wrangler CLI (`npm install -g wrangler`)
- Cloudflare account with Workers AI enabled

### 2️⃣ Clone & Install

```bash
git clone https://github.com/<your‑username>/cf_ai_sysdiagnose_bot.git
cd cf_ai_sysdiagnose_bot/agents-starter
npm install
```

### 3️⃣ Run Locally

```bash
npm run dev
```

Visit http://localhost:5173

### 4️⃣ Deploy

```bash
npm run deploy
```

---

## 🧠 Future Extensions

- Support for `free`, `top`, `htop` output analysis
- Container resource logs (docker stats, cgroup metrics)
- Network performance analysis (`ss`, `netstat`)
- Automatic log‑type detection
- Heatmap visualization of performance metrics
- Integration with monitoring systems (Prometheus, Grafana)

---

## 📜 License

MIT License © 2025 Sina Ahmadi