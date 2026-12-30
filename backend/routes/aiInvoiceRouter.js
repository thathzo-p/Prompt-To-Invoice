import express from "express";
import { requireAuth } from "../middleware/requireAuth.js";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const aiInvoiceRouter = express.Router();

const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.warn("No Gemini API key found in .env");
}

const ai = API_KEY
  ? new GoogleGenAI({ apiKey: API_KEY })
  : null;

// Gemini models
const MODEL_CANDIDATES = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
];

// Build AI prompt
function buildInvoicePrompt(promptText) {
  const invoiceTemplate = {
    invoiceNumber: `INV-${Math.floor(Math.random() * 9000) + 1000}`,
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: "",
    fromBusinessName: "",
    fromEmail: "",
    fromAddress: "",
    fromPhone: "",

    client: {
      name: "",
      email: "",
      address: "",
      phone: "",
    },

    items: [
      {
        id: "1",
        description: "",
        qty: 1,
        unitPrice: 0,
      },
    ],

    taxPercent: 0,
    notes: "",
  };

  return `
You are an invoice generation assistant.

Task:
- Analyze the user's input text.
- Produce a valid JSON object only.
- Do not return markdown.
- Do not return code fences.
- Do not return explanations.
- The JSON must include all fields from the schema below, even if empty.
- Dates must be in YYYY-MM-DD format.
- qty, unitPrice, and taxPercent must be numbers.

Schema:
${JSON.stringify(invoiceTemplate, null, 2)}

User input:
${promptText}

Return JSON only.
`;
}

// Handle Gemini API errors
function classifyError(err) {
  const status = Number(err?.status || err?.code);
  const text = String(err?.message ?? "");

  if (
    /reported as leaked|API_KEY_INVALID|API key not valid|invalid API key|API_KEY_EXPIRED/i.test(text) ||
    status === 401
  ) {
    return [
      502,
      "INVALID_KEY",
      "Gemini rejected the API key. Check GEMINI_API_KEY in backend/.env and restart the backend.",
    ];
  }

  if (status === 403 || /PERMISSION_DENIED/.test(text)) {
    return [
      502,
      "ACCESS_DENIED",
      "Gemini denied access. Check the API key restrictions and project eligibility in Google AI Studio.",
    ];
  }

  if (status === 429 || /RESOURCE_EXHAUSTED/.test(text)) {
    return [
      429,
      "QUOTA_EXCEEDED",
      "Gemini reached a rate or quota limit. Check your project limits in Google AI Studio before retrying.",
    ];
  }

  if (status === 404 || /NOT_FOUND/.test(text)) {
    return [
      502,
      "MODEL_NOT_FOUND",
      "Gemini could not find the requested model or resource. Check available models for this API project.",
    ];
  }

  if (status === 400) {
    return [
      502,
      "INVALID_REQUEST",
      "Gemini rejected the request. Check the project's Gemini API settings and try a shorter invoice description.",
    ];
  }

  if (status === 402) {
    return [
      502,
      "BILLING",
      "Gemini reported a billing issue. Check the project in Google AI Studio.",
    ];
  }

  if (status >= 500) {
    return [
      503,
      "UNAVAILABLE",
      "Gemini is temporarily unavailable. Try again later.",
    ];
  }

  return [
    502,
    "CONNECTION",
    "The backend could not complete the Gemini request. Check its internet connection and retry.",
  ];
}

// Generate invoice using Gemini
aiInvoiceRouter.post("/generate", requireAuth, async (req, res) => {

  // Check API key
  if (!ai) {
    return res.status(500).json({
      success: false,
      message: "Set GEMINI_API_KEY in backend/.env and restart the backend.",
    });
  }

  const prompt = req.body?.prompt;

  // Validate prompt
  if (typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({
      success: false,
      message: "Prompt text is required.",
    });
  }

  const contents = buildInvoicePrompt(prompt.trim());

  // Try available Gemini models
  for (const model of MODEL_CANDIDATES) {
    let response;

    try {
      response = await ai.models.generateContent({
        model,
        contents,
        config: {
          responseMimeType: "application/json",
        },
      });

    } catch (err) {
      const [status, errorType, message] = classifyError(err);

      console.warn(
        "Gemini",
        model,
        "HTTP",
        Number(err?.status) || "unknown",
        errorType
      );

      // Try the next model if the current model is unavailable
      if (
        errorType === "MODEL_NOT_FOUND" &&
        model !== MODEL_CANDIDATES.at(-1)
      ) {
        continue;
      }

      return res.status(status).json({
        success: false,
        message,
        errorType,
      });
    }

    // Convert Gemini response into JSON
    let data;

    try {
      data = JSON.parse(response.text);

    } catch {
      return res.status(502).json({
        success: false,
        message:
          "Gemini returned no readable invoice. Try again with a client, service and price.",
      });
    }

    // Validate invoice items
    if (
      !Array.isArray(data?.items) ||
      !data.items.some(
        (item) =>
          typeof item?.description === "string" &&
          item.description.trim()
      )
    ) {
      return res.status(422).json({
        success: false,
        message:
          "Please include at least one item with its description and price.",
      });
    }

    // Return generated invoice
    return res.json({
      success: true,
      model,
      data,
    });
  }
});

export default aiInvoiceRouter;