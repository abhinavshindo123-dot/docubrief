export const runtime = "edge";
export const maxDuration = 60;
const MAX_CHARS = 30000;

function buildPrompt(text, style) {
  const instruction =
    style === "paragraph"
      ? "Summarize the following document in a single, clear paragraph of 4-6 sentences. Focus on the main argument, key facts, and conclusion. Do not add a title or preamble, just the paragraph."
      : 'Summarize the following document as a concise list of 6-10 key points. Format each point as its own line starting with "- ". Do not add a title, preamble, or closing remarks, just the bullet points.';

  return `${instruction}\n\nDocument:\n"""\n${text}\n"""`;
}

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid request body.", 400);
  }

  const { text, style } = body || {};

  if (!text || typeof text !== "string" || !text.trim()) {
    return jsonError("Please provide some text to summarize.", 400);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return jsonError(
      "Server is missing GEMINI_API_KEY. Add it in your Vercel project's Environment Variables.",
      500
    );
  }

  const truncated = text.slice(0, MAX_CHARS);
  const prompt = buildPrompt(truncated, style === "paragraph" ? "paragraph" : "bullets");

  let geminiRes;
  try {
    geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:streamGenerateContent?alt=sse&key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 1024 },
        }),
      }
    );
  } catch (err) {
    return jsonError("Could not reach the Gemini API. Please try again.", 502);
  }

  if (!geminiRes.ok || !geminiRes.body) {
    const errText = await safeText(geminiRes);
    return jsonError(`Gemini API error (${geminiRes.status}): ${errText}`, 502);
  }

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      const reader = geminiRes.body.getReader();
      let buffer = "";

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;

            const jsonStr = line.slice(5).trim();
            if (!jsonStr || jsonStr === "[DONE]") continue;

            try {
              const parsed = JSON.parse(jsonStr);
              const chunkText =
                parsed?.candidates?.[0]?.content?.parts
                  ?.map((p) => p.text ?? "")
                  .join("") ?? "";
              if (chunkText) controller.enqueue(encoder.encode(chunkText));
            } catch {
              // Partial/incomplete JSON line — ignore and wait for more data.
            }
          }
        }
      } catch (err) {
        controller.enqueue(
          encoder.encode("\n\n[Stream interrupted. Please try again.]")
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}

function jsonError(message, status) {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function safeText(res) {
  try {
    return await res.text();
  } catch {
    return "unknown error";
  }
}
