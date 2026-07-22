import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, Content } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, history } = req.body;

    // history is an array of { role: 'user' | 'model', content: string }
    const formattedHistory: Content[] = (history || []).map((h: any) => ({
      role: h.role,
      parts: [{ text: h.content }],
    }));

    // Add the current message
    formattedHistory.push({
      role: "user",
      parts: [{ text: message }],
    });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: formattedHistory,
      config: {
        systemInstruction: `You are Arbor, an AI assistant powering a Hierarchical Workflow Chat.
The user is having a nested, tree-based conversation with you.
Instead of providing a single long block of text, you must structure your response into distinct logical steps, branches, or concepts.
Each branch should be focused on one specific part of the answer.
If the answer is simple, you can provide just one branch.
If the answer has multiple parts or steps, provide multiple branches.`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: "A brief, friendly introductory sentence or summary. This will be the main response text.",
            },
            branches: {
              type: Type.ARRAY,
              description: "Distinct logical steps or sub-topics of your answer. These will become expandable child nodes in the UI.",
              items: {
                type: Type.OBJECT,
                properties: {
                  title: {
                    type: Type.STRING,
                    description: "A very short, 2-5 word title for this branch.",
                  },
                  content: {
                    type: Type.STRING,
                    description: "The detailed content, explanation, or instructions for this branch. Use markdown formatting.",
                  },
                },
                required: ["title", "content"],
              },
            },
          },
          required: ["summary", "branches"],
        },
      },
    });

    if (!response.text) {
      throw new Error("Empty response from Gemini");
    }

    const data = JSON.parse(response.text);
    res.json(data);
  } catch (error) {
    console.error("Gemini API Error:", error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Failed to generate response." });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
