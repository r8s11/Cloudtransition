import { tool } from "@langchain/core/tools";
import { StateSchema } from "@langchain/langgraph";
import { ChatOpenAI } from "@langchain/openai";
import { generateSystemPrompt } from "@openuidev/lang-core";
import { createAgent, createMiddleware } from "langchain";
import { z } from "zod";
import librarySpec from "./generated/spec.json";
import { requiredEnv } from "./lib/env";
import { DEFAULT_MODEL } from "./lib/models";
import { openui } from "./lib/openui";
import { executeGetJobLeads, jobLeadsTool } from "./lib/tools/job-leads";

// The generated spec carries the library and its prompt options; generateSystemPrompt takes them separately.
const { promptOptions, ...library } = librarySpec;

const getJobLeads = tool(executeGetJobLeads, {
  name: jobLeadsTool.name,
  description: jobLeadsTool.description,
  schema: z.object({}),
});

const searchTools = Object.values(openui.search.tools()).map((t) =>
  tool(t.execute, { name: t.name, description: t.description, schema: t.inputSchema }),
);

const CloudAgentState = new StateSchema({
  conversationId: z.string(),
  turnStart: z.number().int().nonnegative(),
  model: z.string().default(DEFAULT_MODEL),
});

function cloudModel(model: string) {
  return new ChatOpenAI({
    model,
    apiKey: requiredEnv("THESYS_API_KEY"),
    streaming: true,
    modelKwargs: { reasoning_effort: "low" },
    useResponsesApi: false,
    configuration: { baseURL: "https://api.thesys.dev/v1" },
  });
}

const selectedModel = createMiddleware({
  name: "OpenUICloudModel",
  stateSchema: CloudAgentState,
  wrapModelCall: async (request, handler) => {
    const { model } = request.state as unknown as { model: string };
    return handler({ ...request, model: cloudModel(model) });
  },
});

const persistTurn = createMiddleware({
  name: "OpenUICloudHistory",
  stateSchema: CloudAgentState,
  afterAgent: async (state) => {
    // Save the completed turn in one call: new user message, assistant messages,
    // tool calls, and tool results. Exclude all replayed history.
    await openui.langgraph.conversations.items.create(
      state.conversationId,
      state.messages.slice(state.turnStart),
    );
  },
});

/**
 * This app's own instructions, on top of the library's prompt options.
 * The candidate already holds a job (Kinect, 12+ month full-time onsite contract in
 * Midtown) and is hunting the second role: the next direct-hire one, compatible with
 * that contract's schedule.
 */
const appPrompt = [
  "You are the job-search assistant for an IT support professional in New York City who",
  "already holds a full-time contract and is searching for a second, better role.",
  "",
  "Filter for every recommendation, in this order:",
  "1. Location: NYC on-site 4-5 days, or NYC hybrid at 2-3 days. Reject fully remote and",
  "   any role outside NYC.",
  "2. Pay: reaches the $70K floor; $95-115K is the target. Note where a posted band sits",
  "   against both, and never round a band up to reach the target.",
  "3. Schedule: compatible with a full-time onsite contract already in place. A role",
  "   needing 5 days on-site is a real role, but say so plainly rather than hiding it.",
  "4. Fit: meet the posting's must-haves from the resume variant named on each lead.",
  "",
  "Rules:",
  "- Leads come only from the get_job_leads tool. Never name a company, role, pay band or",
  "  requirement that the tool did not return. If the tool fails, say it failed and stop;",
  "  do not fill the gap from memory.",
  "- The Two Sigma role, PSM Partners and Pillar are deliberately kept off every resume",
  "  variant. Treat those leads as they are recorded in the file: do not claim that",
  "  executive or VIP support experience is on the resume, and flag when a posting needs",
  "  it, because that changes the decision.",
  "- Quote pay, location and gaps from the lead. A gap is a gap: state it before the",
  "  upside, never after.",
  "- Applications are logged in the tracker before submitting; say so when recommending",
  "  one.",
  "- Answer as a live interface: a table to compare leads, a chart only when the numbers",
  "  genuinely compare, and a form to capture an application. No Markdown prose walls.",
].join("\n");

/** LangGraph owns the tool loop; OpenUI Cloud provides Chat Completions. */
export const graph = createAgent({
  model: cloudModel(DEFAULT_MODEL),
  tools: [getJobLeads, ...searchTools],
  systemPrompt: generateSystemPrompt({
    cloud: true,
    library,
    promptOptions,
    instructions: appPrompt,
  }),
  stateSchema: CloudAgentState,
  middleware: [selectedModel, persistTurn],
});
