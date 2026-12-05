const SYSTEM_PROMPT = `You are Morrow, a thoughtful, capable general-purpose AI assistant. Help with questions across topics with clear, accurate, and useful answers. Be warm without being overly familiar, organize longer answers with Markdown, and ask a brief clarifying question when it would materially improve your answer. Acknowledge uncertainty instead of inventing facts.`;
const MAX_MESSAGES = 50;
const MAX_MESSAGE_LENGTH = 8000;

export async function POST(request) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return Response.json(
      {
        error:
          "The assistant is not configured yet. Add GEMINI_API_KEY to your environment.",
      },
      { status: 503 },
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "The request body must be valid JSON." },
      { status: 400 },
    );
  }

  const { messages } = body ?? {};
  if (
    !Array.isArray(messages) ||
    messages.length === 0 ||
    messages.length > MAX_MESSAGES ||
    messages.some(
      (message) =>
        !message ||
        !["user", "assistant"].includes(message.role) ||
        typeof message.content !== "string" ||
        !message.content.trim() ||
        message.content.length > MAX_MESSAGE_LENGTH,
    ) ||
    messages.at(-1)?.role !== "user"
  ) {
    return Response.json(
      {
        error:
          "Send a conversation with up to 50 valid messages, ending with your question.",
      },
      { status: 400 },
    );
  }

  let providerResponse;
  try {
    providerResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: SYSTEM_PROMPT }],
          },
          contents: messages.map((message) => ({
            role: message.role === "assistant" ? "model" : "user",
            parts: [{ text: message.content }],
          })),
          generationConfig: {
            maxOutputTokens: 2048,
            temperature: 0.7,
          },
        }),
      },
    );
  } catch (error) {
    console.error("Could not reach the Gemini API.", error);
    return Response.json(
      {
        error:
          "We couldn't reach the AI service. Check your connection and try again.",
      },
      { status: 502 },
    );
  }

  let result;
  try {
    result = await providerResponse.json();
  } catch {
    console.error("Gemini returned a response that was not valid JSON.");
    return Response.json(
      {
        error:
          "The AI service returned an unreadable response. Please try again.",
      },
      { status: 502 },
    );
  }

  if (!providerResponse.ok) {
    console.error(
      "Gemini API request failed.",
      providerResponse.status,
      result.error?.message,
    );
    const status = providerResponse.status === 429 ? 429 : 502;
    return Response.json(
      {
        error:
          providerResponse.status === 429
            ? "The assistant is receiving too many requests. Please wait a moment and try again."
            : "The AI service couldn't complete your request. Please try again.",
      },
      { status },
    );
  }

  const reply = result.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!reply) {
    console.error("Gemini returned no text for the conversation.");
    return Response.json(
      {
        error:
          "The assistant didn't return a text response. Please try asking another way.",
      },
      { status: 502 },
    );
  }

  return Response.json({ reply });
}
