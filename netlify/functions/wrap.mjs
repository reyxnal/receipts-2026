// Netlify AI Gateway: the provider SDK is instantiated with NO arguments.
// Netlify injects the gateway base URL + credentials at runtime, so there
// is no API key to manage. This function is the core feature of the app:
// it turns a messy year log into the receipt verdict.
import OpenAI from "openai";

export default async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  let body;
  try { body = await req.json(); } catch { return Response.json({ error: "bad json" }, { status: 400 }); }
  const text = String(body.text || "").slice(0, 6000);
  if (!text.trim()) return Response.json({ error: "empty" }, { status: 400 });

  if (!process.env.OPENAI_BASE_URL)
    return Response.json({ error: "AI Gateway needs a credit-based plan + one production deploy" }, { status: 503 });
  const client = new OpenAI(); // AI Gateway injects OPENAI_API_KEY / OPENAI_BASE_URL
  const res = await client.responses.create({
    model: "gpt-6-luna", // model from Netlify's official AI Gateway quickstart
    reasoning: { effort: "none" },
    input: [
      {
        role: "system",
        content:
          "You write the verdict printed at the bottom of a novelty receipt for someone's year. " +
          "Exactly 3 short lines. Line 1 starts with 'TOTAL DUE:'. Be specific to their log, warm, " +
          "funny, never generic. No markdown, no emojis.",
      },
      { role: "user", content: `Stats: ${JSON.stringify(body.stats || {})}\n\nYear log:\n${text}` },
    ],
  });
  return Response.json({ verdict: (res.output_text || "").trim() });
};

export const config = { path: "/api/wrap" };
