
import { GoogleGenAI } from "@google/genai";

if (!process.env.GEMINI_API_KEY) {
  throw new Error("Gemini API key is missing!");
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

// Generate embeddings
export const generateEmbedding = async (
  text,
  taskType = "RETRIEVAL_DOCUMENT"
) => {

  const response = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: text,
    config: {
      taskType: taskType,
      outputDimensionality: 768
    }
  });

  return response.embeddings[0].values;
};

// Generate answer
export const generateAnswer = async (
  question,
  context
) => {

  const response = await ai.models.generateContent({

    model: "gemini-3.5-flash-lite",

    contents: `
      You are a helpful document assistant.

      Answer using only the provided context.

      If the answer is unavailable,
      say that you could not find it
      in the uploaded documents.

      Context:
      ${context}

      Question:
      ${question}
    `
  });

  return response.text;
};
