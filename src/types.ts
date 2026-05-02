export type SlideType = "hook" | "body" | "cta";

export interface Slide {
  id: string;
  type: SlideType;
  text: string;
  imagePrompt: string;
  imageUrl?: string;
  audioUrl?: string; // For TTS
  imageParams?: {
    aspectRatio?: '9:16' | '1:1' | '16:9';
    style?: 'photorealistic' | 'anime' | 'abstract' | 'minimalist';
    negativePrompt?: string;
  };
  animationParams?: {
    preset: AnimationPreset;
    duration: number;
    intensity: "subtle" | "medium" | "high";
  };
  textAnimationParams?: {
    preset: TextAnimationPreset;
  };
}

export type AnimationPreset = 
  | "ken-burns" 
  | "parallax" 
  | "pulse" 
  | "cinematic-reveal" 
  | "glitch" 
  | "soft-float" 
  | "particle-overlay" 
  | "split-layer";

export type TextAnimationPreset = "fade-up" | "typewriter" | "slide-left" | "pop-in" | "blur-reveal";

export interface ProjectSettings {
  niche: string;
  musicMood: string;
  customMusicUrl?: string;
  customMusicName?: string;
  voiceProfile: string;
  fontPairing: string;
  hasWatermark: boolean;
  watermarkText: string;
}

export interface Project {
  slides: Slide[];
  settings: ProjectSettings;
}
