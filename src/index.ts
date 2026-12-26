
import Groq from "groq-sdk";
import dotenv from "dotenv";
import readline from "node:readline/promises";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { searchKnowledge } from "./tools/knowledge.js";
import { queryDatabase } from "./tools/database.js";
import { webSearch } from "./tools/web-search.js";

dotenv.config();

const MODEL = "openai/gpt-oss-20b";

const INPUT_PRICE = 0.17;
const CACHED_INPUT_PRICE = 0.09;
const OUTPUT_PRICE = 0.36;

if (!process.env.GROQ_API_KEY) {
  console.error("Error: GROQ_API_KEY is missing from your .env file.");
  process.exit(1);
}

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
  maxRetries: 2,
  timeout: 60000,
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const tools = [
  {
    type: "function" as const,
    function: {
      name: "knowledge_lookup",
      description: "Search the local technical knowledge base.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string" },
        },
        required: ["query"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "database_query",
      description:
        "Search AWS service records. EC2 and Lambda are Compute, S3 is Storage, and RDS is Database.",
      parameters: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: ["Compute", "Storage", "Database"],
          },
        },
        required: ["category"],
      },
    },
  },
  {
    type: "function" as const,
    function: {
      name: "web_search",
      description: "Search Wikipedia for external research information.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string" },
        },
        required: ["query"],
      },
    },
  },
];

async function saveReport(report: unknown, question: string) {
  try {
    const reportsDirectory = path.join(process.cwd(), "reports");

    await mkdir(reportsDirectory, { recursive: true });

    const safeQuestion =
      question
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 40) || "research";

    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-");

    const fileName = `${safeQuestion}-${timestamp}.json`;
    const filePath = path.join(reportsDirectory, fileName);

    await writeFile(
      filePath,
      JSON.stringify(report, null, 2),
      "utf-8"
    );

    console.log("\nResearch report saved successfully!");
    console.log("File:", filePath);

    return true;
  } catch (error) {
    console.error("\nReport saving failed:", error);
    return false;
  }
}

async function runAgent(question: string) {
  const messages: any[] = [
    {
      role: "system",
      content: `
You are an intelligent AI research assistant.

TOOL RULES:
- Use knowledge_lookup for technical concepts.
- Use database_query for AWS service records.
- EC2 and Lambda = Compute.
- S3 = Storage.
- RDS = Database.
- Use web_search for external Wikipedia research.
- Never use the same tool more than once per question.
- Use multiple tools when relevant.
- Never invent tool results, facts, or sources.
- Clearly explain limitations.
      `,
    },
    {
      role: "user",
      content: question,
    },
  ];

  let totalTokens = 0;
  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let totalCachedTokens = 0;
  let totalEstimatedCost = 0;
  let apiRequests = 0;

  const usedTools = new Set<string>();

  function trackUsage(usage: any) {
    if (!usage) return;

    apiRequests++;

    const promptTokens = usage.prompt_tokens ?? 0;
    const completionTokens = usage.completion_tokens ?? 0;

    const cachedTokens = Math.min(
      usage.prompt_tokens_details?.cached_tokens ?? 0,
      promptTokens
    );

    totalTokens += usage.total_tokens ?? 0;
    totalPromptTokens += promptTokens;
    totalCompletionTokens += completionTokens;
    totalCachedTokens += cachedTokens;

    totalEstimatedCost +=
      (
        (promptTokens - cachedTokens) * INPUT_PRICE +
        cachedTokens * CACHED_INPUT_PRICE +
        completionTokens * OUTPUT_PRICE
      ) / 1_000_000;
  }

  for (let turn = 1; turn <= 6; turn++) {
    let response;

    try {
      response = await groq.chat.completions.create({
        model: MODEL,
        messages,
        tools,
        tool_choice: "auto",
      });
    } catch (error: any) {
      throw new Error(`Groq API request failed: ${error.message}`);
    }

    trackUsage(response.usage);

    const message = response.choices[0]?.message;

    if (!message) {
      throw new Error("The AI returned an empty response.");
    }

    messages.push(message);

    if (!message.tool_calls?.length) {
      break;
    }

    for (const toolCall of message.tool_calls) {
      const name = toolCall.function.name;

      if (usedTools.has(name)) {
        messages.push({
          role: "tool",
          tool_call_id: toolCall.id,
          content: "Tool already used. Use the existing results.",
        });
        continue;
      }

      usedTools.add(name);

      let result: unknown;

      try {
        const args = JSON.parse(toolCall.function.arguments);

        console.log(`\nExecuting tool: ${name}`);
        console.log("Arguments:", args);

        switch (name) {
          case "knowledge_lookup":
            result = searchKnowledge(args.query);
            break;

          case "database_query":
            result = queryDatabase(args.category);
            break;

          case "web_search":
            result = await webSearch(args.query);
            break;

          default:
            throw new Error(`Unknown tool: ${name}`);
        }

        console.log("Tool result:", result);
      } catch (error: any) {
        console.error(`Tool execution failed (${name}):`, error.message);
        result = `Tool execution failed: ${error.message}`;
      }

      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: JSON.stringify(result),
      });
    }
  }

  console.log("\nGenerating structured JSON output...");

  let jsonResponse;

  try {
    jsonResponse = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        ...messages,
        {
          role: "user",
          content: `
Create a research report using the actual tool results.

Return valid JSON with exactly this structure:

{
  "title": "Research title",
  "summary": "Short summary",
  "findings": [
    {
      "topic": "Topic name",
      "details": "Explanation",
      "source": "Actual source name"
    }
  ],
  "limitations": ["Any limitations"]
}

Rules:
- Return JSON only.
- Do not invent facts or sources.
- Use only information supported by tool results.
- Identify Wikipedia as the source for web search results.
- Mention unavailable information.
          `,
        },
      ],
      response_format: {
        type: "json_object",
      },
    });
  } catch (error: any) {
    throw new Error(`Report generation failed: ${error.message}`);
  }

  trackUsage(jsonResponse.usage);

  const finalAnswer = jsonResponse.choices[0]?.message?.content;

  if (!finalAnswer) {
    throw new Error("The AI did not return a JSON report.");
  }

  let parsedJSON: any;

  try {
    parsedJSON = JSON.parse(finalAnswer);
  } catch {
    throw new Error("The AI returned invalid JSON.");
  }

  if (
    typeof parsedJSON.title !== "string" ||
    typeof parsedJSON.summary !== "string" ||
    !Array.isArray(parsedJSON.findings) ||
    !Array.isArray(parsedJSON.limitations)
  ) {
    throw new Error("The generated report has an invalid structure.");
  }

  console.log("\n========== RESEARCH REPORT ==========\n");
  console.log(JSON.stringify(parsedJSON, null, 2));

  await saveReport(parsedJSON, question);

  console.log("\n========== TOKEN USAGE ==========");
  console.log("Model:", MODEL);
  console.log("API requests:", apiRequests);
  console.log("Total tokens:", totalTokens);
  console.log("Prompt tokens:", totalPromptTokens);
  console.log("Completion tokens:", totalCompletionTokens);

  console.log("\n========== CACHE METRICS ==========");
  console.log("Cached prompt tokens:", totalCachedTokens);

  const cacheHitRate =
    totalPromptTokens > 0
      ? (totalCachedTokens / totalPromptTokens) * 100
      : 0;

  console.log("Cache hit rate:", cacheHitRate.toFixed(2) + "%");

  console.log("\n========== COST ESTIMATION ==========");
  console.log("Estimated API cost: $" + totalEstimatedCost.toFixed(8));

  console.log("\n========== TOOLS EXECUTED ==========");
  console.log([...usedTools]);
}

async function main() {
  console.log("\n======================================");
  console.log("       AI RESEARCH ASSISTANT");
  console.log("======================================");
  console.log("Model:", MODEL);
  console.log("Type 'exit' to quit.");

  while (true) {
    const question = await rl.question("\nEnter your research question: ");

    if (question.trim().toLowerCase() === "exit") {
      console.log("\nExiting AI Research Assistant. Goodbye!");
      break;
    }

    if (!question.trim()) {
      console.log("Please enter a valid research question.");
      continue;
    }

    try {
      await runAgent(question);
    } catch (error: any) {
      console.error("\nAgent Error:", error.message);
      console.log("You can try another research question.");
    }
  }

  rl.close();
}

main().catch((error: any) => {
  console.error("Application Error:", error.message);
  rl.close();
});