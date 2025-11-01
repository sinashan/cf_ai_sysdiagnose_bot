import { routeAgentRequest, type Schedule } from "agents";
import { getSchedulePrompt } from "agents/schedule";
import { AIChatAgent } from "agents/ai-chat-agent";
import {
  generateId,
  streamText,
  type StreamTextOnFinishCallback,
  stepCountIs,
  createUIMessageStream,
  convertToModelMessages,
  createUIMessageStreamResponse,
  type ToolSet
} from "ai";
import { createWorkersAI } from "workers-ai-provider";
import { processToolCalls, cleanupMessages } from "./utils";
import { tools, executions } from "./tools";
import { SYSTEM_PROMPT, WELCOME_MESSAGE } from "../prompts/prompts";

export interface Env {
  AI: Ai;
}

/**
 * Chat Agent implementation that handles real-time AI chat interactions
 */
export class Chat extends AIChatAgent<Env> {
  /**
   * Handles incoming chat messages and manages the response stream
   */
  async onChatMessage(
    onFinish: StreamTextOnFinishCallback<ToolSet>,
    _options?: { abortSignal?: AbortSignal }
  ) {
    // Collect all tools, including MCP tools
    const allTools = {
      ...tools,
      ...this.mcp.getAITools()
    };

    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        // Clean up incomplete tool calls to prevent API errors
        const cleanedMessages = cleanupMessages(this.messages);

        // Process any pending tool calls from previous messages
        const processedMessages = await processToolCalls({
          messages: cleanedMessages,
          dataStream: writer,
          tools: allTools,
          executions
        });

        // Use Llama model for function calling
        const workersai = createWorkersAI({ binding: this.env.AI });
        const model = workersai("@cf/meta/llama-4-scout-17b-16e-instruct");

        console.log("🔍 Available tools:", Object.keys(allTools));
        console.log("🔍 Processing messages:", processedMessages.length);

        // IMPROVED USER INPUT EXTRACTION
        let userInput = '';
        const lastMessage = processedMessages[processedMessages.length - 1];
        
        console.log("🔍 Last message raw:", JSON.stringify(lastMessage, null, 2));
        
        if (lastMessage) {
          if (typeof lastMessage.content === 'string') {
            userInput = lastMessage.content;
          } else if (Array.isArray(lastMessage.content)) {
            // Handle array of content parts (common in UI frameworks)
            userInput = lastMessage.content
              .filter(part => part.type === 'text')
              .map(part => part.text || part.value || '')
              .join(' ');
          } else if (lastMessage.content && typeof lastMessage.content === 'object') {
            // Handle object content
            userInput = lastMessage.content.text || lastMessage.content.value || '';
          }
        }
        
        // Fallback: check this.messages directly
        if (!userInput && this.messages.length > 0) {
          const originalLastMessage = this.messages[this.messages.length - 1];
          console.log("🔍 Original last message:", JSON.stringify(originalLastMessage, null, 2));
          
          if (originalLastMessage.parts) {
            userInput = originalLastMessage.parts
              .filter(part => part.type === 'text')
              .map(part => part.text)
              .join(' ');
          }
        }
        
        console.log("🔍 Extracted user input:", userInput);
        console.log("🔍 Input length:", userInput.length);
        console.log("🔍 Input preview:", userInput.substring(0, 200));

        let result;

        // ENHANCED PATTERN DETECTION WITH MULTIPLE CHECKS
        const inputLower = userInput.toLowerCase();
        const inputText = userInput.trim();
        
        // Check for iostat patterns
        const hasIostatSignatures = [
          inputLower.includes('avg-cpu'),
          inputLower.includes('device') && inputLower.includes('tps'),
          inputLower.includes('%user') && inputLower.includes('%idle'),
          inputLower.includes('kb_read/s') || inputLower.includes('kb_wrtn/s'),
          inputText.includes('loop0') || inputText.includes('vda'),
          /\d+\.\d+.*\d+\.\d+.*\d+\.\d+.*\d+\.\d+.*\d+\.\d+.*\d+\.\d+/.test(inputText) // 6 decimal numbers in a row
        ];
        
        // Check for vmstat patterns  
        const hasVmstatSignatures = [
          inputLower.includes('procs') && inputLower.includes('memory'),
          inputText.includes(' r ') && inputText.includes(' b ') && inputText.includes('free'),
          inputLower.includes('swpd') && inputLower.includes('cache'),
          /\s+\d+\s+\d+\s+\d+\s+\d+\s+\d+\s+\d+/.test(inputText), // Pattern of 6+ numbers
          inputText.match(/\d+\s+\d+\s+\d+\s+\d{6,}/) // Large numbers typical of memory values
        ];
        
        // Check for question patterns
        const hasQuestionSignatures = [
          inputLower.includes('what'),
          inputLower.includes('explain'),
          inputLower.includes('mean'),
          inputLower.includes('how'),
          inputText.includes('?'),
          inputLower.includes('can you'),
          inputLower.includes('analyze') && !hasIostatSignatures.some(x => x) && !hasVmstatSignatures.some(x => x)
        ];

        const isIostat = hasIostatSignatures.filter(x => x).length >= 2;
        const isVmstat = hasVmstatSignatures.filter(x => x).length >= 2; 
        const isQuestion = hasQuestionSignatures.some(x => x);
        
        console.log("🔍 Pattern detection results:");
        console.log("  - IOSTAT signatures:", hasIostatSignatures.filter(x => x).length, "/ 6");
        console.log("  - VMSTAT signatures:", hasVmstatSignatures.filter(x => x).length, "/ 5");
        console.log("  - QUESTION signatures:", hasQuestionSignatures.filter(x => x).length);
        console.log("  - Final decision: iostat =", isIostat, ", vmstat =", isVmstat, ", question =", isQuestion);

                        if (isIostat) {
                  console.log("🎯 IOSTAT DETECTED - FORCING analyzeIostat");
                  
                  // DEBUG: Check if the tool is actually available
                  console.log("🔧 DEBUG: allTools.analyzeIostat exists:", !!allTools.analyzeIostat);
                  console.log("🔧 DEBUG: analyzeIostat description:", allTools.analyzeIostat?.description);
                  console.log("🔧 DEBUG: analyzeIostat parameters:", allTools.analyzeIostat?.parameters);
                  
                  // DEBUG: Try calling the tool directly
                  try {
                    console.log("🔧 DEBUG: Attempting direct tool call...");
                    const directResult = await allTools.analyzeIostat.execute({ iostat_output: userInput });
                    console.log("🔧 DEBUG: Direct tool call SUCCESS, result length:", directResult.length);
                    console.log("🔧 DEBUG: Direct result preview:", directResult.substring(0, 200));
                  } catch (error) {
                    console.log("🔧 DEBUG: Direct tool call FAILED:", error);
                  }
                  
                  result = streamText({
                    system: `You MUST call the analyzeIostat tool first, then present the complete analysis to the user.
        
        After calling the tool, show the user the full analysis results in a clear, readable format.`,
                    messages: [
                      {
                        role: "user",
                        content: `Analyze this iostat output:\n\n${userInput}`
                      }
                    ],
                    model,
                    tools: {
                      analyzeIostat: allTools.analyzeIostat
                    },
                    toolChoice: { type: "tool", toolName: "analyzeIostat" },
                    maxTokens: 2000,
                    // Add debug callbacks
                    onStepFinish: (step) => {
                      console.log("🔧 DEBUG: Step finished:", step.stepType);
                      if (step.stepType === 'tool-call') {
                        console.log("🔧 DEBUG: Tool call step:", step.toolName, step.args);
                      }
                      if (step.stepType === 'tool-result') {
                        console.log("🔧 DEBUG: Tool result step:", step.result);
                      }
                    },
                  });
                }
                else if (isVmstat) {
                  console.log("🎯 VMSTAT DETECTED - FORCING analyzeVmstat");
                  
                  // DEBUG: Check if the tool is actually available
                  console.log("🔧 DEBUG: allTools.analyzeVmstat exists:", !!allTools.analyzeVmstat);
                  console.log("🔧 DEBUG: analyzeVmstat description:", allTools.analyzeVmstat?.description);
                  console.log("🔧 DEBUG: analyzeVmstat parameters:", allTools.analyzeVmstat?.parameters);
                  
                  // DEBUG: Try calling the tool directly
                  try {
                    console.log("🔧 DEBUG: Attempting direct tool call...");
                    const directResult = await allTools.analyzeVmstat.execute({ vmstat_output: userInput });
                    console.log("🔧 DEBUG: Direct tool call SUCCESS, result length:", directResult.length);
                    console.log("🔧 DEBUG: Direct result preview:", directResult.substring(0, 200));
                  } catch (error) {
                    console.log("🔧 DEBUG: Direct tool call FAILED:", error);
                  }
                  
                  result = streamText({
                    system: `You MUST call the analyzeVmstat tool first, then present the complete analysis to the user.
        
        After calling the tool, show the user the full analysis results in a clear, readable format.`,
                    messages: [
                      {
                        role: "user",
                        content: `Analyze this vmstat output:\n\n${userInput}`
                      }
                    ],
                    model,
                    tools: {
                      analyzeVmstat: allTools.analyzeVmstat
                    },
                    toolChoice: { type: "tool", toolName: "analyzeVmstat" },
                    maxTokens: 2000,
                    // Add debug callbacks
                    onStepFinish: (step) => {
                      console.log("🔧 DEBUG: Step finished:", step.stepType);
                      if (step.stepType === 'tool-call') {
                        console.log("🔧 DEBUG: Tool call step:", step.toolName, step.args);
                      }
                      if (step.stepType === 'tool-result') {
                        console.log("🔧 DEBUG: Tool result step:", step.result);
                      }
                    },
                  });
                }
                        else if (isVmstat) {
                  console.log("🎯 VMSTAT DETECTED - FORCING analyzeVmstat");
                  
                  // DEBUG: Check if the tool is actually available
                  console.log("🔧 DEBUG: allTools.analyzeVmstat exists:", !!allTools.analyzeVmstat);
                  console.log("🔧 DEBUG: analyzeVmstat description:", allTools.analyzeVmstat?.description);
                  console.log("🔧 DEBUG: analyzeVmstat parameters:", allTools.analyzeVmstat?.parameters);
                  
                  // DEBUG: Try calling the tool directly
                  try {
                    console.log("🔧 DEBUG: Attempting direct tool call...");
                    const directResult = await allTools.analyzeVmstat.execute({ vmstat_output: userInput });
                    console.log("🔧 DEBUG: Direct tool call SUCCESS, result length:", directResult.length);
                    console.log("🔧 DEBUG: Direct result preview:", directResult.substring(0, 200));
                  } catch (error) {
                    console.log("🔧 DEBUG: Direct tool call FAILED:", error);
                  }
                  
                  result = streamText({
                    system: `You MUST call the analyzeVmstat tool first, then present the complete analysis to the user.
        
        After calling the tool, show the user the full analysis results in a clear, readable format.`,
                    messages: [
                      {
                        role: "user",
                        content: `Analyze this vmstat output:\n\n${userInput}`
                      }
                    ],
                    model,
                    tools: {
                      analyzeVmstat: allTools.analyzeVmstat
                    },
                    toolChoice: { type: "tool", toolName: "analyzeVmstat" },
                    maxTokens: 2000,
                    // Add debug callbacks
                    onStepFinish: (step) => {
                      console.log("🔧 DEBUG: Step finished:", step.stepType);
                      if (step.stepType === 'tool-call') {
                        console.log("🔧 DEBUG: Tool call step:", step.toolName, step.args);
                      }
                      if (step.stepType === 'tool-result') {
                        console.log("🔧 DEBUG: Tool result step:", step.result);
                      }
                    },
                  });
                }
        else if (isQuestion || userInput.length > 0) {
          console.log("🎯 QUESTION/GENERAL DETECTED - FORCING explainMetric");
          
          let metric = userInput;
          if (inputLower.includes('iowait')) metric = 'iowait';
          else if (inputLower.includes('load')) metric = 'load average';
          else if (inputLower.includes('cpu')) metric = 'cpu';
          else if (inputLower.includes('memory')) metric = 'memory';
          else if (inputLower.includes('iostat')) metric = 'iostat';
          else if (inputLower.includes('vmstat')) metric = 'vmstat';
          else if (inputLower.includes('tps')) metric = 'tps';
          
          result = streamText({
            system: `You MUST call the explainMetric tool first, then present the complete explanation to the user.

After calling the tool, show the user the full explanation in a clear, helpful format.`,
            messages: [
              {
                role: "user",
                content: `Explain: ${metric}`
              }
            ],
            model,
            tools: {
              explainMetric: allTools.explainMetric
            },
            toolChoice: { type: "tool", toolName: "explainMetric" },
            maxTokens: 1500, // Increased for response
          });
        }
        else {
          console.log("🎯 FALLBACK - Empty input, using explainMetric");
          
          result = streamText({
            system: `${SYSTEM_PROMPT}\n\n${WELCOME_MESSAGE}\n\nUse the explainMetric tool to provide guidance.`,
            messages: [
              {
                role: "user",
                content: "Please provide help with system diagnostics"
              }
            ],
            model,
            tools: {
              explainMetric: allTools.explainMetric
            },
            toolChoice: { type: "tool", toolName: "explainMetric" },
            maxTokens: 500,
          });
        }

        // Merge the result stream into the UI writer
        writer.merge(result.toUIMessageStream());

        // Use the original onFinish callback
        result.on("finish", async (r) => {
          console.log("✅ Stream finished. Final output:", r.text);
          console.log("✅ Tool results output:", r.toolResults?.map(tr => tr.output));
          
          // Call the original onFinish
          if (onFinish) {
            onFinish(r as any);
          }
        });
      }
    });

    return createUIMessageStreamResponse({ stream });
  }

  async executeTask(description: string, _task: Schedule<string>) {
    await this.saveMessages([
      ...this.messages,
      {
        id: generateId(),
        role: "user",
        parts: [
          {
            type: "text",
            text: `Running scheduled task: ${description}`
          }
        ],
        metadata: {
          createdAt: new Date()
        }
      }
    ]);
  }
}

/**
 * Worker entry point that routes incoming requests to the appropriate handler
 */
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Handle check for API key (not needed for Workers AI, but keep for compatibility)
    if (url.pathname === "/check-open-ai-key") {
      return Response.json({
        success: true // Always return true since we're using Workers AI
      });
    }

    // Route the request to our agent
    return (
      (await routeAgentRequest(request, env, ctx)) ||
      new Response("Not found", { status: 404 })
    );
  }
} satisfies ExportedHandler<Env>;