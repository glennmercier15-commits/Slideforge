import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(express.json());

  // API endpoints
  app.post("/api/generate-slides", async (req, res) => {
    try {
      const { niche } = req.body;
      const apiKey = process.env.OPENROUTER_API_KEY;

      if (!apiKey) {
        return res.status(500).json({ error: "OPENROUTER_API_KEY environment variable is required" });
      }

      const prompt = `Generate a carousel slide script for TikTok / YouTube Shorts about the niche: "${niche}".
Return exactly 4-6 slides. The first slide must be an engaging hook. The last slide must be a Call to Action (CTA).
Each slide needs a 'type' (hook, body, cta), 'text' (the overlay text), and 'imagePrompt' (an ultra-realistic, cinematic professional prompt for the background image).
Also assign a 'textAnimation' preset for each slide from these options: 'fade-up', 'typewriter', 'slide-left', 'pop-in', 'blur-reveal'.
Keep text punchy and short (under 15 words per slide).

Return ONLY a valid JSON object with this structure:
{
  "title": "Script Title",
  "musicMood": "Descriptive mood",
  "slides": [
    {
      "id": "sequential_id",
      "type": "hook | body | cta",
      "text": "The slide text",
      "imagePrompt": "Detailed prompt",
      "textAnimation": "fade-up | typewriter | slide-left | pop-in | blur-reveal"
    }
  ]
}`;

      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "anthropic/claude-3-haiku", // A reasonably fast model for this
          messages: [
            {
              role: "user",
              content: prompt,
            },
          ],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error("OpenRouter Error:", errText);
        return res.status(response.status).json({ error: errText });
      }

      const completion = await response.json();
      const content = completion.choices[0]?.message?.content || "";
      
      const jsonString = content.replace(/```json\n?|\n?```/g, '').trim();
      const parsedData = JSON.parse(jsonString);

      res.json(parsedData);
    } catch (e: any) {
      console.error("Failed to generate slides:", e);
      res.status(500).json({ error: e.message || "Failed to generate slides" });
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

  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
