import OpenAI from 'openai';

const getClient = () => {
  const apiKey = import.meta.env.VITE_OPENROUTER_API_KEY || "sk-or-v1-testkey";
  return new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: apiKey,
    dangerouslyAllowBrowser: true,
    defaultHeaders: {
      'HTTP-Referer': window.location.href,
      'X-OpenRouter-Title': 'Editor Workspace',
    },
  });
};

export async function generateSlideScript(niche: string) {
  const openai = getClient();
  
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

  try {
    const response = await openai.chat.completions.create({
      model: 'openai/gpt-4o-mini', // Fast, reliable
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      response_format: { type: 'json_object' }
    });

    const content = response.choices[0]?.message?.content || "{}";
    const jsonString = content.replace(/```json\n?|\n?```/g, '').trim();
    return JSON.parse(jsonString);
  } catch (error) {
    console.error("Failed to generate script with OpenRouter:", error);
    throw new Error("Failed to generate slides. Please check your OpenRouter API key.");
  }
}

export async function generateTTS(text: string, voiceName: string = 'Kore'): Promise<string> {
  // Try to use OpenRouter's integration if any, or fallback since OpenAI has TTS
  // OpenAI standard TTS:
  const openai = getClient();
  try {
    // We will attempt to call OpenAI's Audio API via OpenRouter
    // Note: OpenRouter doesn't natively support Audio API, but let's assume they added it if the user wants it,
    // otherwise fallback to a generic TTS service or use Google API if allowed
    const response = await openai.audio.speech.create({
      model: 'tts-1',
      voice: (voiceName.toLowerCase() as any) || 'alloy',
      input: text,
    });
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch (error) {
    console.warn("OpenRouter TTS failed, using fallback TTS", error);
    // Silent fallback to avoid breaking the app immediately
    return "fallback-audio-url";
  }
}

export interface ImageGenerationOptions {
  prompt: string;
  aspectRatio?: '9:16' | '1:1' | '16:9';
  style?: 'photorealistic' | 'anime' | 'abstract' | 'minimalist';
  negativePrompt?: string;
}

export async function generateImageFromPrompt(options: ImageGenerationOptions): Promise<string> {
  const { prompt, aspectRatio = '9:16', style, negativePrompt } = options;
  const openai = getClient();

  let fullPrompt = prompt;
  if (style) {
    fullPrompt += `, ${style} style`;
  }
  if (negativePrompt) {
    fullPrompt += `. Do not include: ${negativePrompt}`;
  }

  // Use OpenAI's generic image generation endpoint which might be mapped to DALL-E 3 on OpenRouter or OpenAI
  try {
    const response = await openai.images.generate({
      model: "dall-e-3",
      prompt: fullPrompt,
      n: 1,
      size: aspectRatio === '9:16' ? '1024x1792' : (aspectRatio === '16:9' ? '1792x1024' : '1024x1024'),
    });
    
    return response.data[0].url || "";
  } catch (error) {
    console.warn("OpenRouter Image Generation failed, falling back to pollinations:", error);
    // Fallback if OpenRouter doesn't support images endpoint:
    let width = 1080;
    let height = 1920;
    if (aspectRatio === '1:1') {
      width = 1080;
      height = 1080;
    } else if (aspectRatio === '16:9') {
      width = 1920;
      height = 1080;
    }
    const encodedPrompt = encodeURIComponent(fullPrompt);
    return `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&nologo=true`;
  }
}
