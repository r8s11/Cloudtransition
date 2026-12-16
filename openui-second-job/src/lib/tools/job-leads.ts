/**
 * Job-leads tool: reads the verified leads file from the local workspace.
 *
 * The lead data already exists and is verified (postings read on the employer's own
 * page, with pay, gaps and résumé notes). The agent must never invent a vacancy:
 * this tool returns exactly what the file says, or an error.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";

/** The workspace file, resolved one level up from this app (Cloudtransition root). */
const LEADS_PATH = path.resolve(
  process.cwd(),
  "../interviews/job-leads-2026-11.md",
);

export const jobLeadsTool = {
  type: "function" as const,
  name: "get_job_leads",
  description:
    "Read the verified IT job leads for the job search: each lead's company, role, " +
    "location, posted pay, the résumé variant to start from, and why it fits or its " +
    "gaps. Use this for any question about which jobs to apply for, what a posting " +
    "asks for, or how a role matches the résumé. The file is the only source of leads; " +
    "never name a company from memory.",
  parameters: {
    type: "object",
    properties: {},
    required: [],
    additionalProperties: false,
    strict: false,
  },
};

export async function executeGetJobLeads(
  _argsJson: string,
  ctx: { signal?: AbortSignal } = {},
): Promise<string> {
  try {
    const text = await readFile(LEADS_PATH, { encoding: "utf-8", signal: ctx.signal });
    return text;
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return `Job leads file is unavailable: ${detail}`;
  }
}