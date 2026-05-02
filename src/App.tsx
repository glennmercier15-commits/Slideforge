/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { EditorWorkspace } from './components/EditorWorkspace';
import { Project } from './types';
import { generateSlideScript } from './lib/gemini';

export default function App() {
  const [view, setView] = useState<'dashboard' | 'editor'>('dashboard');
  const [project, setProject] = useState<Project | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);

  const handleSelectNiche = async (niche: string) => {
    setView('editor');
    setIsLoadingAi(true);
    setProject({
      slides: [{ id: 'loading', type: 'hook', text: 'Generating...', imagePrompt: '' }],
      settings: { niche, musicMood: 'Ambient', voiceProfile: 'Kore', fontPairing: 'Inter', hasWatermark: true, watermarkText: `@${niche.split(' ')[0].replace(/[^a-zA-Z]/g, '')}` }
    });

    try {
      const generated = await generateSlideScript(niche);
      
      const newSlides = generated.slides.map((s: any, idx: number) => ({
        id: Math.random().toString(),
        type: s.type || (idx === 0 ? 'hook' : 'body'),
        text: s.text || '',
        imagePrompt: s.imagePrompt || '',
        animationParams: { preset: 'ken-burns', duration: 4, intensity: 'medium' },
        textAnimationParams: { preset: s.textAnimation || 'fade-up' }
      }));
      
      setProject(prev => prev ? { ...prev, slides: newSlides } : null);
    } catch (e) {
      console.error(e);
      // Fallback
      setProject(prev => prev ? {
        ...prev,
        slides: [
          { id: '1', type: 'hook', text: `3 Secrets about ${niche}`, imagePrompt: `Cinematic mysterious background for ${niche}` },
          { id: '2', type: 'body', text: 'Detail #1 is mind blowing', imagePrompt: 'Abstract detail' },
          { id: '3', type: 'cta', text: 'Subscribe for more.', imagePrompt: 'Clean minimalist background' }
        ]
      } : null);
    } finally {
      setIsLoadingAi(false);
    }
  };

  const handleManualMode = () => {
    setProject(null);
    setView('editor');
  };

  return (
    <div className="min-h-screen bg-[#050505] text-neutral-200">
      {view === 'dashboard' ? (
        <Dashboard onSelectNiche={handleSelectNiche} onManualMode={handleManualMode} />
      ) : (
        <EditorWorkspace 
          initialProject={project} 
          onBack={() => setView('dashboard')} 
          isLoadingAi={isLoadingAi}
        />
      )}
    </div>
  );
}
