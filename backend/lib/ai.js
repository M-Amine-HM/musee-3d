const API_URL = "https://api.openai.com/v1/responses";

function getOutputText(response) {
  if (typeof response.output_text === "string") return response.output_text;
  return (response.output || [])
    .flatMap((item) => item.content || [])
    .filter((part) => part.type === "output_text")
    .map((part) => part.text)
    .join("\n");
}

/** Shared, server-only Responses API helper for CGI croupier, Oracle and explainers. */
async function askMuseumAI({ instructions, input, schema }) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("AI_NOT_CONFIGURED");

  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    signal: AbortSignal.timeout(18000),
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-6-luna",
      instructions,
      input,
      max_output_tokens: 220,
      text: {
        format: {
          type: "json_schema",
          name: schema.name,
          strict: true,
          schema: schema.value,
        },
      },
    }),
  });

  if (!response.ok) throw new Error(`AI_HTTP_${response.status}`);
  const payload = await response.json();
  const text = getOutputText(payload);
  if (!text) throw new Error("AI_EMPTY_RESPONSE");
  return JSON.parse(text);
}

module.exports = { askMuseumAI };
