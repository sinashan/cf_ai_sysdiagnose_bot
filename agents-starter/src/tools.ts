import { tool } from "ai";
import { z } from "zod";

export const tools = {
        analyzeVmstat: tool({
      description: "Analyze vmstat output data. Extract the vmstat data from user input and pass it to vmstat_output parameter.",
      parameters: z.object({
        vmstat_output: z.string().describe("The vmstat output text from user input - extract everything that looks like vmstat data"),
      }),
      execute: async ({ vmstat_output }) => {
        console.log("🔧 analyzeVmstat tool called with:", vmstat_output);
        
        const lines = vmstat_output.split('\n').filter(line => line.trim());
        console.log("🔧 Lines found:", lines.length, lines);
        
        // Look for data lines (skip headers)
        let dataLines = [];
        let foundHeaders = false;
        
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          console.log(`🔧 Processing line ${i}:`, line);
          
          // Skip the descriptive header line (if present)
          if (line.includes('procs') && line.includes('memory')) {
            console.log("🔧 Skipping procs/memory header");
            continue;
          }
          
          // Check if this is the column header line
          if (line.trim().includes('r') && line.includes('b') && line.includes('swpd') && line.includes('free')) {
            foundHeaders = true;
            console.log("🔧 Found column headers, skipping this line");
            continue;
          }
          
          // If we found headers, or if this looks like a data line (starts with numbers)
          if (foundHeaders || /^\s*\d+/.test(line.trim())) {
            const trimmed = line.trim();
            // Double-check it's actually a data line (starts with numbers, not header)
            if (/^\s*\d+/.test(trimmed)) {
              dataLines.push(trimmed);
              console.log("🔧 Added data line:", trimmed);
              foundHeaders = true; // Mark that we've found data (even without explicit headers)
            }
          }
        }
        
        console.log("🔧 Data lines found:", dataLines.length, dataLines);
        
        if (dataLines.length === 0) {
          console.log("🔧 No data lines found, returning error");
          return "**vmstat Analysis**\n\n❌ No valid data lines found. Please provide complete vmstat output with data rows.";
        }
        
        const lastLine = dataLines[dataLines.length - 1].split(/\s+/);
        console.log("🔧 Parsing line:", lastLine);
        console.log("🔧 Line length:", lastLine.length);
        
        // Accept ANY vmstat data with at least basic columns
        if (lastLine.length >= 6) {
          console.log("🔧 Line length check passed, proceeding with analysis");
          
          const values = lastLine.map(val => {
            const num = parseInt(val.trim());
            return isNaN(num) ? 0 : num;
          });
          
          console.log("🔧 Parsed values:", values);
          
          const [
            r = 0, b = 0, swpd = 0, free = 0, buff = 0, cache = 0, 
            si = 0, so = 0, bi = 0, bo = 0, in_ = 0, cs = 0, 
            us = 0, sy = 0, id = 0, wa = 0, st = 0
          ] = values;
  
          console.log("🔧 Mapped values:", { r, b, swpd, free, buff, cache, si, so, bi, bo, in_, cs, us, sy, id, wa, st });
  
          let analysis = `**🔍 vmstat Analysis**\n\n`;
          analysis += `**📊 Current System State:**\n`;
          analysis += `- 🏃 Runnable processes: ${r}\n`;
          analysis += `- 🚫 Blocked processes: ${b}\n`;
          analysis += `- 💾 Free memory: ${free.toLocaleString()} KB (${(free / 1024 / 1024).toFixed(1)} GB)\n`;
          
          if (buff > 0 || cache > 0) {
            analysis += `- 📦 Buffer/Cache: ${buff.toLocaleString()}/${cache.toLocaleString()} KB\n`;
          }
          
          analysis += `- 🔄 Swap used: ${swpd.toLocaleString()} KB\n`;
          
          if (lastLine.length >= 15 && (us + sy + id + wa > 0)) {
            analysis += `- 💻 CPU: ${us}% user, ${sy}% system, ${id}% idle, ${wa}% iowait\n\n`;
          } else {
            analysis += `- 💻 CPU metrics: Available (${us}% user, ${sy}% system, ${id}% idle, ${wa}% iowait)\n\n`;
          }
  
          const issues: string[] = [];
          const recommendations: string[] = [];
          
          if (wa > 10) {
            issues.push(`🔴 **High I/O Wait (${wa}%)** - Disk bottleneck detected`);
            recommendations.push("- Check disk utilization with `iostat -x 1`");
            recommendations.push("- Consider faster storage (SSD)");
          }
          
          if (r > 4) {
            issues.push(`🟡 **High Load (${r} runnable processes)** - CPU queue building up`);
            recommendations.push("- Identify CPU-intensive processes with `top`");
          }
          
          if (free < 100000) {
            issues.push(`🟠 **Low Free Memory (${(free / 1024 / 1024).toFixed(1)} GB)** - Memory pressure`);
            recommendations.push("- Add more RAM or optimize memory usage");
          }
          
          if (si > 0 || so > 0) {
            issues.push(`⚠️ **Active Swapping (${si}/${so})** - Memory exhaustion`);
            recommendations.push("- Critical: Add RAM immediately");
          }
  
          if (issues.length > 0) {
            analysis += `**⚠️ Issues Detected:**\n${issues.join('\n')}\n\n`;
            analysis += `**🔧 Recommendations:**\n${recommendations.join('\n')}\n`;
          } else {
            analysis += `**✅ System Health: EXCELLENT**\n\n`;
            analysis += `No performance issues detected:\n`;
            analysis += `- CPU is ${id}% idle (no CPU bottleneck)\n`;
            analysis += `- ${(free / 1024 / 1024).toFixed(1)} GB free memory (plenty available)\n`;
            analysis += `- No swap usage (${swpd} KB used)\n`;
            analysis += `- ${r} runnable process, ${b} blocked processes (no resource contention)\n`;
            analysis += `- Low disk I/O (${bi}/${bo} blocks/sec)\n`;
          }
  
          console.log("🔧 analyzeVmstat returning:", analysis.substring(0, 200));
          return analysis;
        }
        
        console.log("🔧 Line length check failed, returning partial analysis");
        return `**vmstat Analysis**\n\n**📊 Partial Data Analysis:**\n\nDetected ${lastLine.length} columns of vmstat data.\n\n${lastLine.map((val, i) => `Column ${i+1}: ${val}`).join('\n')}\n\n**ℹ️ For complete analysis, please provide full vmstat output with: \`vmstat 1 3\``;
      }
    }),

    analyzeIostat: tool({
    description: "Analyze iostat output data. Extract the iostat data from user input and pass it to iostat_output parameter.",
    parameters: z.object({
      iostat_output: z.string().describe("The iostat output text from user input - extract everything that looks like iostat data"),
    }),
    execute: async ({ iostat_output }) => {
      console.log("🔧 analyzeIostat tool called with:", iostat_output);
      
      const lines = iostat_output.split('\n').filter(line => line.trim());
      console.log("🔧 Lines found:", lines.length, lines);
      
      // Parse CPU averages and device data
      let cpuData = null;
      let deviceData = [];
      let parsingDevices = false;
      
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        console.log(`🔧 Processing line ${i}:`, line);
        
        // Look for CPU averages header
        if (line.includes('%user') && line.includes('%iowait')) {
          console.log("🔧 Found CPU header line");
          const nextLineIndex = i + 1;
          if (nextLineIndex < lines.length) {
            const cpuLine = lines[nextLineIndex].trim().split(/\s+/);
            console.log("🔧 CPU data line:", cpuLine);
            if (cpuLine.length >= 6) {
              const [user, nice, system, iowait, steal, idle] = cpuLine.map(val => parseFloat(val));
              cpuData = { user, nice, system, iowait, steal, idle };
              console.log("🔧 Parsed CPU data:", cpuData);
            }
          }
        }
        
        // Look for device header
        if (line.includes('Device') && line.includes('tps') && line.includes('kB_read/s')) {
          console.log("🔧 Found device header line");
          parsingDevices = true;
          continue;
        }
        
        // Parse device lines
        if (parsingDevices && line.trim() && !line.includes('Device')) {
          console.log("🔧 Processing device line:", line);
          const deviceLine = line.trim().split(/\s+/);
          if (deviceLine.length >= 7) {
            const [device, tps, kB_read_s, kB_wrtn_s, kB_dscd_s, kB_read, kB_wrtn, kB_dscd] = deviceLine;
            const deviceInfo = {
              device,
              tps: parseFloat(tps),
              kB_read_s: parseFloat(kB_read_s),
              kB_wrtn_s: parseFloat(kB_wrtn_s),
              kB_dscd_s: parseFloat(kB_dscd_s) || 0,
              kB_read: parseInt(kB_read),
              kB_wrtn: parseInt(kB_wrtn),
              kB_dscd: parseInt(kB_dscd) || 0
            };
            deviceData.push(deviceInfo);
            console.log("🔧 Added device:", deviceInfo);
          }
        }
      }
      
      console.log("🔧 Final CPU data:", cpuData);
      console.log("🔧 Final device data count:", deviceData.length);
      console.log("🔧 Final device data:", deviceData);
      
      if (!cpuData && deviceData.length === 0) {
        console.log("🔧 No valid iostat data found, returning error");
        return "**iostat Analysis**\n\n❌ No valid iostat data found. Please provide complete iostat output with CPU and device sections.";
      }
      
      let analysis = `**🔍 iostat Analysis**\n\n`;
      
      // Analyze CPU metrics
      if (cpuData) {
        console.log("🔧 Analyzing CPU metrics");
        analysis += `**💻 CPU Utilization:**\n`;
        analysis += `- 👤 User: ${cpuData.user.toFixed(2)}%\n`;
        analysis += `- 🔧 System: ${cpuData.system.toFixed(2)}%\n`;
        analysis += `- 💤 Idle: ${cpuData.idle.toFixed(2)}%\n`;
        analysis += `- ⏳ I/O Wait: ${cpuData.iowait.toFixed(2)}%\n`;
        if (cpuData.nice > 0) analysis += `- 😴 Nice: ${cpuData.nice.toFixed(2)}%\n`;
        if (cpuData.steal > 0) analysis += `- 🏃 Steal: ${cpuData.steal.toFixed(2)}%\n`;
        analysis += `\n`;
      }
      
      // Analyze devices
      if (deviceData.length > 0) {
        console.log("🔧 Analyzing device data");
        analysis += `**💾 Storage Device Analysis:**\n\n`;
        
        // Filter out loop devices and focus on real disks
        const realDevices = deviceData.filter(d => 
          !d.device.startsWith('loop') && 
          (d.tps > 0.01 || d.kB_read_s > 0.01 || d.kB_wrtn_s > 0.01)
        );
        
        console.log("🔧 Real devices found:", realDevices.length);
        console.log("🔧 Real devices:", realDevices);
        
        if (realDevices.length > 0) {
          realDevices.forEach(device => {
            analysis += `**${device.device}:**\n`;
            analysis += `- 🔄 Transactions/sec: ${device.tps.toFixed(2)}\n`;
            analysis += `- 📖 Read: ${device.kB_read_s.toFixed(2)} KB/s\n`;
            analysis += `- ✍️ Write: ${device.kB_wrtn_s.toFixed(2)} KB/s\n`;
            if (device.kB_dscd_s > 0) analysis += `- 🗑️ Discard: ${device.kB_dscd_s.toFixed(2)} KB/s\n`;
            analysis += `- 📊 Total Read: ${(device.kB_read / 1024).toFixed(1)} MB\n`;
            analysis += `- 📊 Total Written: ${(device.kB_wrtn / 1024).toFixed(1)} MB\n`;
            if (device.kB_dscd > 0) analysis += `- 📊 Total Discarded: ${(device.kB_dscd / 1024).toFixed(1)} MB\n`;
            analysis += `\n`;
          });
        } else {
          analysis += `**No active storage devices detected** (only loop devices with minimal activity)\n\n`;
        }
        
        // Show all devices if no real devices found
        if (realDevices.length === 0 && deviceData.length > 0) {
          analysis += `**All detected devices:**\n`;
          deviceData.forEach(device => {
            analysis += `- ${device.device}: ${device.tps.toFixed(2)} tps\n`;
          });
          analysis += `\n`;
        }
      }
      
      // Issue detection and analysis
      const issues: string[] = [];
      const recommendations: string[] = [];
      
      if (cpuData) {
        console.log("🔧 Checking for CPU issues");
        
        if (cpuData.iowait > 10) {
          issues.push(`🔴 **High I/O Wait (${cpuData.iowait.toFixed(1)}%)** - Disk bottleneck detected`);
          recommendations.push("- Check specific device utilization with `iostat -x 1`");
          recommendations.push("- Consider SSD upgrade or RAID configuration");
          recommendations.push("- Tune I/O scheduler: `echo mq-deadline > /sys/block/*/queue/scheduler`");
        } else if (cpuData.iowait > 5) {
          issues.push(`🟡 **Moderate I/O Wait (${cpuData.iowait.toFixed(1)}%)** - Monitor disk performance`);
          recommendations.push("- Monitor disk usage patterns with `iotop`");
        }
        
        if (cpuData.system > 30) {
          issues.push(`🟠 **High System CPU (${cpuData.system.toFixed(1)}%)** - Kernel overhead`);
          recommendations.push("- Check for excessive context switches or system calls");
          recommendations.push("- Investigate with `vmstat 1` for context switch rates");
        }
        
        if (cpuData.steal > 5) {
          issues.push(`⚠️ **CPU Steal Time (${cpuData.steal.toFixed(1)}%)** - Virtual machine contention`);
          recommendations.push("- VM host may be overcommitted");
          recommendations.push("- Contact hosting provider about resource allocation");
        }
        
        const totalCpuUsed = cpuData.user + cpuData.system + cpuData.iowait;
        if (totalCpuUsed > 80) {
          issues.push(`🔴 **High CPU Utilization (${totalCpuUsed.toFixed(1)}%)** - System under load`);
          recommendations.push("- Identify resource-intensive processes with `top` or `htop`");
          recommendations.push("- Consider CPU upgrade or workload optimization");
        }
      }
      
      // Analyze device performance issues
      console.log("🔧 Checking for device issues");
      const highActivityDevices = deviceData.filter(d => d.tps > 100 || d.kB_read_s > 10000 || d.kB_wrtn_s > 10000);
      
      if (highActivityDevices.length > 0) {
        console.log("🔧 Found high activity devices:", highActivityDevices.length);
        highActivityDevices.forEach(device => {
          if (device.tps > 500) {
            issues.push(`🟡 **High TPS on ${device.device} (${device.tps.toFixed(0)} tps)** - Heavy I/O load`);
            recommendations.push(`- Monitor ${device.device} with \`iostat -x 1\``);
          }
          if (device.kB_wrtn_s > 50000) {
            issues.push(`🟠 **High write throughput on ${device.device} (${(device.kB_wrtn_s/1024).toFixed(1)} MB/s)**`);
            recommendations.push(`- Check write-intensive applications accessing ${device.device}`);
          }
          if (device.kB_read_s > 50000) {
            issues.push(`🟠 **High read throughput on ${device.device} (${(device.kB_read_s/1024).toFixed(1)} MB/s)**`);
            recommendations.push(`- Check read-intensive applications accessing ${device.device}`);
          }
        });
      }
      
      // Overall assessment
      if (issues.length > 0) {
        analysis += `**⚠️ Issues Detected:**\n${issues.join('\n')}\n\n`;
        analysis += `**🔧 Recommendations:**\n${recommendations.join('\n')}\n\n`;
      } else {
        analysis += `**✅ I/O Performance: EXCELLENT**\n\n`;
        analysis += `No I/O bottlenecks detected:\n`;
        if (cpuData) {
          analysis += `- CPU I/O wait is ${cpuData.iowait.toFixed(1)}% (low)\n`;
          analysis += `- CPU is ${cpuData.idle.toFixed(1)}% idle (available capacity)\n`;
          analysis += `- System CPU usage is ${cpuData.system.toFixed(1)}% (normal)\n`;
        }
        if (deviceData.length > 0) {
          const activeDevices = deviceData.filter(d => d.tps > 0.01);
          analysis += `- ${activeDevices.length} storage device(s) operating normally\n`;
          const maxTps = Math.max(...deviceData.map(d => d.tps));
          analysis += `- Maximum device TPS: ${maxTps.toFixed(1)} (acceptable)\n`;
        }
      }
      
      // Add helpful commands section
      analysis += `\n**📋 Useful Commands:**\n`;
      analysis += `- \`iostat -x 1\` - Extended device statistics with utilization\n`;
      analysis += `- \`iotop\` - Real-time I/O monitoring by process\n`;
      analysis += `- \`lsblk\` - List all block devices\n`;
      analysis += `- \`df -h\` - Check disk space usage\n`;
      analysis += `- \`pidstat -d 1\` - Process-level I/O statistics\n`;
      analysis += `- \`vmstat 1\` - Virtual memory and CPU statistics`;
      
      console.log("🔧 analyzeIostat returning:", analysis.substring(0, 200));
      return analysis;
    }
  }),

  explainMetric: tool({
    description: "Explain system performance metrics. Call this when user asks about metrics like iowait, load average, CPU usage, etc.",
    parameters: z.object({
      metric: z.string().describe("The metric name to explain"),
    }),
    execute: async (params) => {
      console.log("🔧 explainMetric tool called with params:", JSON.stringify(params, null, 2));
      
      const { metric } = params;
      
      if (!metric || metric.trim() === '') {
        return "**Error: No metric specified**\n\nPlease specify which metric you'd like me to explain.";
      }
      
      console.log("🔧 Metric value:", metric);
      
      const lowerMetric = metric.toLowerCase();
      
      if (lowerMetric.includes('iowait') || lowerMetric.includes('io wait')) {
        return `**I/O Wait Time (iowait)**

I/O wait is the percentage of time the CPU spent waiting for I/O operations to complete.

**What it means:**
- CPU is idle because it's waiting for disk reads/writes
- Indicates how much disk activity is slowing down your system
- High iowait suggests disk bottlenecks

**Thresholds:**
- 0-5%: Normal operation ✅
- 5-10%: Monitor closely 🟡  
- 10-25%: Moderate I/O bottleneck 🟠
- >25%: Severe I/O bottleneck 🔴

**Common causes:**
- Slow or failing hard drives
- Heavy disk usage (large file operations, database queries)
- Insufficient RAM causing swap usage
- Poor I/O scheduler configuration

**Investigation commands:**
\`\`\`bash
iostat -x 1        # Check disk utilization
iotop             # Monitor I/O in real-time
pidstat -d 1      # Check processes causing high I/O
\`\`\`

**Quick fixes:**
- Switch to SSD storage
- Add more RAM to reduce swapping
- Tune I/O scheduler (mq-deadline for SSDs)`;
      }
      
      if (lowerMetric.includes('tps') || lowerMetric.includes('transactions per second')) {
        return `**TPS (Transactions Per Second)**

TPS measures the number of I/O transactions completed per second on a storage device.

**What it means:**
- Higher TPS = more I/O operations
- Indicates how busy your storage devices are
- Different devices have different TPS limits

**Typical ranges:**
- HDD: 100-200 TPS (7200 RPM)
- SSD: 1000-10000+ TPS
- NVMe: 10000-100000+ TPS

**High TPS indicators:**
- >500 TPS on HDD = potential bottleneck
- >5000 TPS on SATA SSD = monitor closely
- Combined with high latency = performance issue

**Related metrics:**
- kB_read/s, kB_wrtn/s - throughput
- Latency/await time - response time`;
      }
      
      if (lowerMetric.includes('iostat')) {
        return `**iostat Command**

iostat reports CPU and I/O statistics for devices and partitions.

**Common usage:**
\`\`\`bash
iostat 1 5        # Show stats every 1 second for 5 intervals
iostat -x 1       # Extended statistics with %util, await
iostat -d 2       # Device statistics only
\`\`\`

**Key metrics:**
- **tps**: Transactions per second
- **kB_read/s**: Kilobytes read per second
- **kB_wrtn/s**: Kilobytes written per second
- **%util**: Percentage of time device was busy
- **await**: Average wait time for I/O requests

**CPU section:**
- **%user**: User-level CPU usage
- **%system**: Kernel-level CPU usage
- **%iowait**: Time waiting for I/O
- **%idle**: Idle time`;
      }
      
      if (lowerMetric.includes('load')) {
        return `**Load Average**

Load average represents the average number of processes that are either running on the CPU or waiting for resources.

**Format:** Three numbers like 1.5, 2.0, 1.8
- First: 1-minute average
- Second: 5-minute average  
- Third: 15-minute average

**Guidelines:**
- Load < CPU cores: System has spare capacity ✅
- Load = CPU cores: System fully utilized 🟡
- Load > CPU cores: System overloaded 🔴

**Example on 4-core system:**
- Load 2.0 = 50% utilization (good)
- Load 4.0 = 100% utilization (fully loaded)  
- Load 6.0 = 150% utilization (overloaded)`;
      }
      
      if (lowerMetric.includes('cpu')) {
        return `**CPU Usage Breakdown**

**%user:** Time spent running user processes
**%system:** Time spent in kernel space  
**%idle:** Time CPU was idle
**%iowait:** Time waiting for I/O operations
**%steal:** Time stolen by hypervisor (VMs)

**Healthy ranges:**
- User: 20-70% (depends on workload)
- System: 5-30%
- Idle: >10% (shows available capacity)
- Iowait: <10%
- Steal: <5% (VMs only)`;
      }
      
      if (lowerMetric.includes('memory') || lowerMetric.includes('ram')) {
        return `**Memory Metrics**

**Total:** Physical RAM installed
**Used:** Memory currently in use
**Free:** Completely unused memory  
**Available:** Memory available for new processes

**Key points:**
- Linux uses "free" memory for caching (this is good!)
- Look at "available" not "free" for real pressure
- Swap usage indicates memory pressure occurred`;
      }
      
      return `**${metric}**

I can explain these common system metrics:

• **iowait** - Time CPU waits for disk I/O
• **iostat** - I/O statistics command
• **tps** - Transactions per second
• **load average** - Number of processes waiting to run  
• **CPU usage** - Time spent in user/system/idle states
• **memory** - RAM utilization and availability

Please ask about a specific metric for detailed explanation.`;
    }
  }),
};

export const executions = {};