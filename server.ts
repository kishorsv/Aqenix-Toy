import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Route for secure server-side Gemini generation
  app.post("/api/generate", async (req, res) => {
    try {
      const { prompt, promptMode, systemContext } = req.body;
      
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ 
          error: "GEMINI_API_KEY is not configured. Please add your Gemini API key in the Settings > Secrets menu." 
        });
      }

      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      // Use gemini-3.5-flash which is fast, cost-effective, and highly accurate for structured JSON output
      const model = 'gemini-3.5-flash';

      const response = await ai.models.generateContent({
        model,
        contents: `
          ${systemContext}
          
          Task: Generate a beautiful 3D voxel art model of: "${prompt}".
          
          Strict Rules:
          1. Use approximately 150 to 600 voxels.
          2. The model must be centered at x=0, z=0.
          3. The bottom of the model must be at y=0 or slightly higher.
          4. Ensure the structure is physically plausible (connected).
          5. Coordinates x, y, z should be integers.
          6. If the request is a bird (or has wings/flying attributes), assign appropriate values to the optional 'part' field for voxels to enable animations:
             - 'wing_l' (left wing voxels)
             - 'wing_r' (right wing voxels)
             - 'body' (main body voxels)
             - 'head' (head voxels)
             - 'tail' (tail voxels)
             - 'leg_l' / 'leg_r' (leg voxels)
             - 'beak' / 'eye' / 'crest' (head features)
          
          Return ONLY a JSON array of objects following the response schema.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                x: { type: Type.INTEGER },
                y: { type: Type.INTEGER },
                z: { type: Type.INTEGER },
                color: { type: Type.STRING, description: "Hex color code e.g. #FF5500" },
                part: { 
                  type: Type.STRING, 
                  description: "Optional part name for animated models: 'wing_l', 'wing_r', 'body', 'head', 'tail', 'leg_l', 'leg_r', 'beak', 'eye', 'crest'" 
                }
              },
              required: ["x", "y", "z", "color"]
            }
          }
        }
      });

      if (!response.text) {
        throw new Error("No response content from Gemini API");
      }

      const parsedData = JSON.parse(response.text);
      res.json(parsedData);
    } catch (error: any) {
      console.error("Gemini generation error:", error);
      res.status(500).json({ error: error.message || "Failed to generate voxel model" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
