import React, { useState, useEffect } from 'react';
import { Project, Slide } from '../types';
import { Button } from './ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from './ui/tabs';
import { ScrollArea } from './ui/scroll-area';
import { Separator } from './ui/separator';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Switch } from './ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Slider } from './ui/slider';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { ChevronLeft, Play, Pause, Download, Plus, Trash2, Image as ImageIcon, Wand2, RefreshCw, CheckCircle2, Layers, Settings2 } from 'lucide-react';
import { PreviewCanvas } from './PreviewCanvas';

interface EditorWorkspaceProps {
  initialProject: Project | null;
  onBack: () => void;
  isLoadingAi: boolean;
}

export function EditorWorkspace({ initialProject, onBack, isLoadingAi }: EditorWorkspaceProps) {
  const [project, setProject] = useState<Project>(initialProject || {
    slides: [{ id: '1', type: 'hook', text: 'New Slide', imagePrompt: '' }],
    settings: { niche: 'Manual', musicMood: 'Ambient', fontPairing: 'Inter', hasWatermark: false, watermarkText: '' }
  });
  
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [exportStage, setExportStage] = useState('Initializing...');
  const [exportUrl, setExportUrl] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<'slides' | 'preview' | 'settings'>('preview');
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isGeneratingTTS, setIsGeneratingTTS] = useState(false);

  const activeSlide = project.slides[activeSlideIndex] || project.slides[0];

  const updateActiveSlide = (updates: Partial<Slide>) => {
    const newSlides = [...project.slides];
    newSlides[activeSlideIndex] = { ...newSlides[activeSlideIndex], ...updates };
    setProject({ ...project, slides: newSlides });
  };

  const handleGenerateTTS = async () => {
    if (!activeSlide.text) return;
    setIsGeneratingTTS(true);
    try {
      const { generateTTS } = await import('../lib/gemini');
      const audioUrl = await generateTTS(activeSlide.text, project.settings.voiceProfile);
      updateActiveSlide({ audioUrl });
    } catch (e) {
      console.error("Failed to generate TTS", e);
      alert("Failed to generate TTS. Please try again.");
    } finally {
      setIsGeneratingTTS(false);
    }
  };

  const handleGenerateImage = async () => {
    if (!activeSlide.imagePrompt) return;
    setIsGeneratingImage(true);
    try {
      const { generateImageFromPrompt } = await import('../lib/gemini');
      const base64Image = await generateImageFromPrompt({
        prompt: activeSlide.imagePrompt,
        ...activeSlide.imageParams
      });
      updateActiveSlide({ imageUrl: base64Image });
    } catch (e) {
      console.error("Failed to generate image", e);
      alert("Failed to generate image. Try again.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === 'string') {
        updateActiveSlide({ imageUrl: result });
      }
    };
    reader.readAsDataURL(file);
  };

  const addSlide = () => {
    const newSlide: Slide = { id: Math.random().toString(), type: 'body', text: 'New Point', imagePrompt: '' };
    setProject({ ...project, slides: [...project.slides, newSlide] });
    setActiveSlideIndex(project.slides.length);
  };

  const [isGeneratingAll, setIsGeneratingAll] = useState(false);

  const handleGenerateAllMedia = async () => {
    setIsGeneratingAll(true);
    try {
      const { generateTTS, generateImageFromPrompt } = await import('../lib/gemini');
      const newSlides = [...project.slides];
      for (let i = 0; i < newSlides.length; i++) {
        const slide = newSlides[i];
        let hasChanges = false;
        
        if (!slide.imageUrl && slide.imagePrompt) {
          try {
            slide.imageUrl = await generateImageFromPrompt({
              prompt: slide.imagePrompt,
              ...slide.imageParams
            });
            hasChanges = true;
          } catch(e) { console.error(e) }
        }
        if (!slide.audioUrl && slide.text) {
          try {
            slide.audioUrl = await generateTTS(slide.text, project.settings.voiceProfile);
            hasChanges = true;
          } catch(e) { console.error(e) }
        }
        
        if (hasChanges) {
          setProject(prev => {
            const up = [...prev.slides];
            up[i] = slide;
            return { ...prev, slides: up };
          });
        }
      }
    } catch (e) {
      console.error("Failed to generate all media", e);
      alert("An error occurred while generating some media.");
    } finally {
      setIsGeneratingAll(false);
    }
  };

  const removeSlide = (index: number) => {
    if (project.slides.length <= 1) return;
    const newSlides = project.slides.filter((_, i) => i !== index);
    setProject({ ...project, slides: newSlides });
    if (activeSlideIndex >= index) {
      setActiveSlideIndex(Math.max(0, activeSlideIndex - 1));
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    setExportProgress(0);
    setExportStage('Initializing...');
    setExportUrl(null);
    try {
      const { renderVideo } = await import('../lib/export');
      const url = await renderVideo(project, (progress, stageName) => {
        setExportProgress(progress);
        if (stageName) setExportStage(stageName);
      });
      setExportUrl(url);
      setExportProgress(100);
      setExportStage('Render Complete!');
    } catch (e) {
      console.error('Failed to export video', e);
      alert('Failed to export video. See console for details.');
      setIsExporting(false);
    }
  };


  return (
    <div className="flex flex-col lg:flex-row h-screen bg-[#0E0E10] text-neutral-200 font-sans overflow-hidden">
      
      {/* MOBILE HEADER */}
      <div className="lg:hidden flex items-center justify-between p-4 border-b border-neutral-800 bg-[#141517]">
        <Button variant="ghost" size="icon" onClick={onBack} className="text-neutral-400 hover:text-white">
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <span className="font-medium text-sm">
          {mobileTab === 'slides' ? 'Slides' : mobileTab === 'settings' ? 'Settings' : 'Preview'}
        </span>
        <div className="w-9"></div> {/* spacer */}
      </div>

      {/* LEFT SIDEBAR: Slide List */}
      <div className={`w-full lg:w-64 border-r border-neutral-800 flex-col bg-[#141517] ${mobileTab === 'slides' ? 'flex flex-1' : 'hidden lg:flex'}`}>
        <div className="hidden lg:flex p-4 border-b border-neutral-800 items-center justify-between">
          <Button variant="ghost" size="icon" onClick={onBack} className="text-neutral-400 hover:text-white hover:bg-neutral-800">
            <ChevronLeft className="w-5 h-5" />
          </Button>
          <span className="font-medium text-sm">Slides</span>
          <Button variant="ghost" size="icon" onClick={addSlide} className="text-neutral-400 hover:text-white hover:bg-neutral-800">
            <Plus className="w-4 h-4" />
          </Button>
        </div>
        <div className="lg:hidden p-4 border-b border-neutral-800 flex items-center justify-between">
           <Button variant="secondary" onClick={addSlide} className="w-full bg-neutral-800 text-white hover:bg-neutral-700">
             <Plus className="w-4 h-4 mr-2" /> Add Slide
           </Button>
        </div>
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3">
            {project.slides.map((slide, i) => (
              <div 
                key={slide.id} 
                className={`group relative p-3 rounded-lg border cursor-pointer transition-all ${activeSlideIndex === i ? 'bg-neutral-800 border-neutral-600' : 'bg-neutral-900 border-neutral-800 hover:border-neutral-700'}`}
                onClick={() => {
                  setActiveSlideIndex(i);
                  if (window.innerWidth < 1024) setMobileTab('preview');
                }}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono text-neutral-500 uppercase">0{i+1} • {slide.type}</span>
                  {project.slides.length > 1 && (
                    <button onClick={(e) => { e.stopPropagation(); removeSlide(i); }} className="text-neutral-600 hover:text-red-400 opacity-100 lg:opacity-0 group-hover:opacity-100 transition-opacity">
                      <Trash2 className="w-4 h-4 lg:w-3 lg:h-3" />
                    </button>
                  )}
                </div>
                <p className="text-sm line-clamp-2 leading-relaxed opacity-90">{slide.text || 'Empty Slide'}</p>
                <div className="mt-2 flex gap-1">
                  {slide.imageUrl ? <CheckCircle2 className="w-3 h-3 text-emerald-500" /> : <ImageIcon className="w-3 h-3 text-neutral-600" />}
                  {slide.audioUrl ? <CheckCircle2 className="w-3 h-3 text-emerald-500" /> : <Layers className="w-3 h-3 text-neutral-600" />}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
        <div className="p-4 border-t border-neutral-800">
          <Button 
            className="w-full bg-orange-500/10 text-orange-400 hover:bg-orange-500/20 hover:text-orange-300 border border-orange-500/20"
            disabled={isGeneratingAll || isLoadingAi}
            onClick={handleGenerateAllMedia}
          >
            {isGeneratingAll ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <Wand2 className="w-4 h-4 mr-2" />}
            {isGeneratingAll ? 'Generating...' : 'Auto-Generate All Media'}
          </Button>
        </div>
      </div>

      {/* CENTER: Canvas */}
      <div className={`flex-1 flex-col bg-[#0A0A0C] relative ${mobileTab === 'preview' ? 'flex' : 'hidden lg:flex'}`}>
        <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
          {isLoadingAi ? (
            <div className="flex flex-col items-center justify-center text-neutral-500 gap-4">
              <RefreshCw className="w-8 h-8 animate-spin text-orange-500" />
              <p className="font-mono text-sm uppercase tracking-wider text-center">Generating Slide Script & Prompts...</p>
            </div>
          ) : (
            <div className="relative shadow-2xl rounded-2xl overflow-hidden ring-1 ring-white/10 max-h-full" style={{ width: 'min(100%, 400px)', aspectRatio: '9/16' }}>
              <PreviewCanvas slide={activeSlide} isPlaying={isPlaying} settings={project.settings} />
            </div>
          )}
        </div>
        
        {/* Player Controls */}
        <div className="h-20 lg:h-20 border-t border-neutral-800 bg-[#141517] flex items-center justify-between lg:justify-center gap-4 px-4 sm:px-6">
          <Button variant="outline" size="icon" className="rounded-full w-12 h-12 border-neutral-700 bg-neutral-800 hover:bg-neutral-700 hover:text-white text-neutral-300 shrink-0" onClick={() => setIsPlaying(!isPlaying)} disabled={isLoadingAi}>
            {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-1" />}
          </Button>
          <div className="text-xs font-mono text-neutral-500 flex-1 text-center lg:w-24 lg:flex-none">
            {isPlaying ? '00:03 / 00:05' : '00:00 / 00:05'}
          </div>
          <Button className="bg-white text-black hover:bg-neutral-200 font-medium tracking-wide shadow-[0_0_15px_rgba(255,255,255,0.1)] shrink-0" disabled={isLoadingAi} onClick={handleExport}>
            <Download className="w-4 h-4 sm:mr-2" />
            <span className="hidden sm:inline">Export MP4</span>
          </Button>
        </div>
      </div>

      <Dialog open={isExporting} onOpenChange={setIsExporting}>
        <DialogContent className="sm:max-w-md bg-neutral-900 border-neutral-800 text-white w-[90vw] max-w-md">
          <DialogHeader>
            <DialogTitle>Rendering Carousel Video</DialogTitle>
            <DialogDescription className="text-neutral-400">
              Generating H.264 MP4 with animated transitions and AI text-to-speech.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col items-center justify-center p-6 space-y-6">
            {exportProgress < 100 ? (
              <div className="w-full space-y-4">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-medium text-neutral-300">{exportStage}</span>
                  <span className="font-mono text-neutral-500">{exportProgress}%</span>
                </div>
                <div className="w-full bg-neutral-800 rounded-full h-2 overflow-hidden shadow-inner">
                  <div 
                    className="bg-orange-500 h-full transition-all duration-300 ease-out" 
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
                <p className="text-xs text-neutral-500 text-center uppercase tracking-wider font-mono">Processing Assets...</p>
              </div>
            ) : (
              <>
                <CheckCircle2 className="w-16 h-16 text-green-500" />
                <p className="text-lg font-medium">Render Complete!</p>
                <div className="flex gap-4 w-full pt-4">
                  <Button variant="outline" className="flex-1 border-neutral-700 hover:bg-neutral-800" onClick={() => setIsExporting(false)}>Close</Button>
                  {exportUrl ? (
                    <Button 
                      className="flex-1 bg-orange-600 hover:bg-orange-700 text-white" 
                      onClick={() => {
                        const a = document.createElement('a');
                        a.href = exportUrl;
                        a.download = 'carousel.mp4';
                        a.click();
                      }}
                    >
                      Download
                    </Button>
                  ) : (
                    <Button className="flex-1 bg-orange-600 hover:bg-orange-700 text-white" disabled>Download</Button>
                  )}
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* RIGHT SIDEBAR: Settings */}
      <div className={`w-full lg:w-80 border-l border-neutral-800 flex-col bg-[#141517] ${mobileTab === 'settings' ? 'flex flex-1' : 'hidden lg:flex'}`}>
        <Tabs defaultValue="slide" className="w-full flex-1 flex flex-col min-h-0">
          <TabsList className="w-full justify-start rounded-none border-b border-neutral-800 bg-transparent p-0 h-14 shrink-0">
            <TabsTrigger value="slide" className="flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-white data-[state=active]:bg-transparent data-[state=active]:shadow-none text-neutral-400 data-[state=active]:text-white">Slide</TabsTrigger>
            <TabsTrigger value="text-anim" className="flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-white data-[state=active]:bg-transparent data-[state=active]:shadow-none text-neutral-400 data-[state=active]:text-white">Text Anim</TabsTrigger>
            <TabsTrigger value="project" className="flex-1 rounded-none border-b-2 border-transparent data-[state=active]:border-white data-[state=active]:bg-transparent data-[state=active]:shadow-none text-neutral-400 data-[state=active]:text-white">Project</TabsTrigger>
          </TabsList>
          
          <ScrollArea className="flex-1">
            <TabsContent value="slide" className="p-4 sm:p-6 space-y-6 sm:space-y-8 m-0 outline-none">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-neutral-400 text-xs font-mono uppercase tracking-wider">Overlay Text</Label>
                  <Button variant="ghost" size="sm" className="h-6 px-2 text-[10px] bg-neutral-800 text-neutral-300">Auto-Format</Button>
                </div>
                <Textarea 
                  value={activeSlide?.text || ''} 
                  onChange={(e) => updateActiveSlide({ text: e.target.value })}
                  className="bg-neutral-900 border-neutral-800 focus-visible:ring-1 focus-visible:ring-neutral-700 resize-none min-h-[100px] text-base leading-relaxed"
                  placeholder="Enter hook or body text..."
                />
                <div className="flex gap-2 relative z-10">
                  <Button 
                    variant="secondary" 
                    className="flex-1 bg-neutral-800 text-neutral-200 hover:bg-neutral-700 drop-shadow-sm min-w-[120px]" 
                    size="sm"
                    onClick={handleGenerateTTS}
                    disabled={isGeneratingTTS || !activeSlide?.text}
                  >
                    {isGeneratingTTS ? <RefreshCw className="w-3 h-3 mr-2 animate-spin" /> : <Play className="w-3 h-3 mr-2" />}
                    {isGeneratingTTS ? 'Generating Audio...' : 'Generate AI Voiceover'}
                  </Button>
                  {activeSlide.audioUrl && (
                    <audio src={activeSlide.audioUrl} controls className="h-8 max-w-[140px] opacity-80 mt-0.5" />
                  )}
                </div>
              </div>

              <Separator className="bg-neutral-800" />

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-neutral-400 text-xs font-mono uppercase tracking-wider">Background Image</Label>
                </div>
                <div className="space-y-3">
                  <Textarea 
                    value={activeSlide?.imagePrompt || ''} 
                    onChange={(e) => updateActiveSlide({ imagePrompt: e.target.value })}
                    className="bg-neutral-900 border-neutral-800 focus-visible:ring-1 focus-visible:ring-neutral-700 resize-none text-sm text-neutral-300"
                    placeholder="Enter cinematic AI prompt..."
                  />
                  <div className="flex gap-2 relative z-10 flex-wrap sm:flex-nowrap">
                    <Button 
                      variant="secondary" 
                      className="flex-1 bg-neutral-800 text-neutral-200 hover:bg-neutral-700 drop-shadow-sm min-w-[120px]" 
                      size="sm"
                      onClick={handleGenerateImage}
                      disabled={isGeneratingImage || !activeSlide?.imagePrompt}
                    >
                      {isGeneratingImage ? <RefreshCw className="w-3 h-3 mr-2 animate-spin" /> : <Wand2 className="w-3 h-3 mr-2" />}
                      {isGeneratingImage ? 'Generating...' : 'Generate AI'}
                    </Button>
                    <div className="flex-1 relative min-w-[120px]">
                        <Button variant="secondary" className="w-full bg-neutral-800 text-neutral-200 hover:bg-neutral-700 drop-shadow-sm" size="sm">
                          <ImageIcon className="w-3 h-3 mr-2" />
                          Upload
                        </Button>
                        <input 
                          type="file" 
                          accept="image/*" 
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                          onChange={handleImageUpload}
                        />
                      </div>
                    </div>
                    {/* Advanced Image Params */}
                    <div className="pt-4 space-y-4 border-t border-neutral-800 mt-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-neutral-500 text-[10px] uppercase font-mono">Aspect Ratio</Label>
                          <Select value={activeSlide.imageParams?.aspectRatio || '9:16'} onValueChange={(val: any) => updateActiveSlide({ imageParams: { ...activeSlide.imageParams, aspectRatio: val } })}>
                            <SelectTrigger className="bg-neutral-900 border-neutral-800 h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-neutral-900 border-neutral-800 text-white z-50">
                              <SelectItem value="9:16">9:16 (Vertical)</SelectItem>
                              <SelectItem value="1:1">1:1 (Square)</SelectItem>
                              <SelectItem value="16:9">16:9 (Horizontal)</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-neutral-500 text-[10px] uppercase font-mono">Style</Label>
                          <Select value={activeSlide.imageParams?.style || 'photorealistic'} onValueChange={(val: any) => updateActiveSlide({ imageParams: { ...activeSlide.imageParams, style: val } })}>
                            <SelectTrigger className="bg-neutral-900 border-neutral-800 h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="bg-neutral-900 border-neutral-800 text-white z-50">
                              <SelectItem value="photorealistic">Photorealistic</SelectItem>
                              <SelectItem value="anime">Anime</SelectItem>
                              <SelectItem value="abstract">Abstract</SelectItem>
                              <SelectItem value="minimalist">Minimalist</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-neutral-500 text-[10px] uppercase font-mono">Negative Prompt</Label>
                        <Input 
                          value={activeSlide.imageParams?.negativePrompt || ''}
                          onChange={(e) => updateActiveSlide({ imageParams: { ...activeSlide.imageParams, negativePrompt: e.target.value } })}
                          className="bg-neutral-900 border-neutral-800 h-8 text-xs"
                          placeholder="e.g. blurry, low quality"
                        />
                      </div>
                    </div>
                </div>
              </div>

              <Separator className="bg-neutral-800" />
              
              <div className="space-y-4">
                <Label className="text-neutral-400 text-xs font-mono uppercase tracking-wider">Animation Preset</Label>
                <Select value={activeSlide?.animationParams?.preset || 'ken-burns'} onValueChange={(val: any) => updateActiveSlide({ animationParams: { ...activeSlide?.animationParams, preset: val } as any })}>
                  <SelectTrigger className="w-full bg-neutral-900 border-neutral-800">
                    <SelectValue placeholder="Select preset" />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-900 border-neutral-800 text-white z-50 relative pointer-events-auto">
                    <SelectItem value="ken-burns">Ken Burns Effect</SelectItem>
                    <SelectItem value="parallax">Parallax Drift</SelectItem>
                    <SelectItem value="pulse">Soft Pulse</SelectItem>
                    <SelectItem value="cinematic-reveal">Cinematic Reveal</SelectItem>
                    <SelectItem value="soft-float">Soft Float</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4 pb-8 lg:pb-0">
                <div className="flex items-center justify-between">
                  <Label className="text-neutral-400 text-xs font-mono uppercase tracking-wider">Duration (s)</Label>
                  <span className="text-xs text-neutral-500 font-mono">{activeSlide?.animationParams?.duration || 5}s</span>
                </div>
                <Slider 
                  defaultValue={[5]} 
                  max={10} min={2} step={0.5} 
                  value={[activeSlide?.animationParams?.duration || 5]}
                  onValueChange={(vals) => updateActiveSlide({ animationParams: { ...activeSlide?.animationParams, duration: vals[0] } as any })}
                  className="py-4"
                />
              </div>

            </TabsContent>
            
            <TabsContent value="text-anim" className="p-4 sm:p-6 space-y-6 sm:space-y-8 m-0 outline-none">
              <div className="space-y-4">
                <Label className="text-neutral-400 text-xs font-mono uppercase tracking-wider">Text Animation Preset</Label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: 'fade-up', label: 'Fade Up' },
                    { id: 'typewriter', label: 'Typewriter' },
                    { id: 'slide-left', label: 'Slide Right-to-Left' },
                    { id: 'pop-in', label: 'Pop In' },
                    { id: 'blur-reveal', label: 'Blur Reveal' }
                  ].map((preset) => (
                    <Button
                      key={preset.id}
                      variant="outline"
                      className={`justify-start border-neutral-800 ${activeSlide?.textAnimationParams?.preset === preset.id ? 'bg-orange-500/10 border-orange-500/50 text-orange-400' : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white'}`}
                      onClick={() => updateActiveSlide({ textAnimationParams: { preset: preset.id as any } })}
                    >
                      {activeSlide?.textAnimationParams?.preset === preset.id && (
                        <div className="w-2 h-2 rounded-full bg-orange-500 mr-2" />
                      )}
                      <span className={activeSlide?.textAnimationParams?.preset === preset.id ? '' : 'ml-4'}>{preset.label}</span>
                    </Button>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="project" className="p-4 sm:p-6 space-y-6 sm:space-y-8 m-0 outline-none">
              <div className="space-y-4">
                <Label className="text-neutral-400 text-xs font-mono uppercase tracking-wider">Niche / Theme</Label>
                <Input value={project.settings.niche} readOnly className="bg-neutral-900 border-neutral-800 text-neutral-400 cursor-not-allowed" />
              </div>
              
              <div className="space-y-4">
                <Label className="text-neutral-400 text-xs font-mono uppercase tracking-wider">Voice Profile</Label>
                 <Select value={project.settings.voiceProfile || 'Kore'} onValueChange={(val) => setProject({...project, settings: {...project.settings, voiceProfile: val}})}>
                  <SelectTrigger className="w-full bg-neutral-900 border-neutral-800 z-50">
                    <SelectValue placeholder="Select voice" />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-900 border-neutral-800 text-white z-50 relative">
                    <SelectItem value="Kore">Kore (Warm, Female)</SelectItem>
                    <SelectItem value="Charon">Charon (Deep, Male)</SelectItem>
                    <SelectItem value="Puck">Puck (Energetic, Male)</SelectItem>
                    <SelectItem value="Fenrir">Fenrir (Gravelly, Male)</SelectItem>
                    <SelectItem value="Zephyr">Zephyr (Light, Female)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4">
                <Label className="text-neutral-400 text-xs font-mono uppercase tracking-wider">Background Music</Label>
                 <Select value={project.settings.musicMood || 'Ambient'} onValueChange={(val) => setProject({...project, settings: {...project.settings, musicMood: val, customMusicUrl: undefined, customMusicName: undefined}})}>
                  <SelectTrigger className="w-full bg-neutral-900 border-neutral-800 z-50">
                    <SelectValue placeholder="Select mood" />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-900 border-neutral-800 text-white z-50 relative">
                    <SelectItem value="Ambient">Ambient & Chill</SelectItem>
                    <SelectItem value="Lo-Fi">Lo-Fi Beats</SelectItem>
                    <SelectItem value="Cinematic">Epic Cinematic</SelectItem>
                    <SelectItem value="Upbeat">Upbeat & Viral</SelectItem>
                    <SelectItem value="Worship">Church / Worship</SelectItem>
                    <SelectItem value="Custom">Custom File (Upload)</SelectItem>
                  </SelectContent>
                </Select>
                {project.settings.musicMood === 'Custom' && (
                  <div className="pt-2">
                    <Label htmlFor="custom-bg-music" className="cursor-pointer flex items-center justify-center w-full min-h-[40px] px-3 py-2 border border-dashed border-neutral-700 rounded-md bg-neutral-900 hover:bg-neutral-800 transition-colors">
                      {project.settings.customMusicUrl ? (
                         <div className="text-sm text-neutral-300 truncate w-full text-center">
                           🎵 {project.settings.customMusicName || 'Custom track loaded'}
                         </div>
                      ) : (
                         <div className="text-sm text-neutral-400">
                           <span className="font-medium text-orange-500">Upload MP3/WAV</span> or drag and drop
                         </div>
                      )}
                      <input 
                        id="custom-bg-music" 
                        type="file" 
                        accept="audio/mp3,audio/wav,audio/mpeg" 
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const url = URL.createObjectURL(file);
                            setProject({ ...project, settings: { ...project.settings, customMusicUrl: url, customMusicName: file.name }});
                          }
                        }}
                      />
                    </Label>
                  </div>
                )}
              </div>

              <div className="space-y-4">
                 <Label className="text-neutral-400 text-xs font-mono uppercase tracking-wider">Typography</Label>
                 <Select value={project.settings.fontPairing || 'Inter'} onValueChange={(val) => setProject({...project, settings: {...project.settings, fontPairing: val}})}>
                  <SelectTrigger className="w-full bg-neutral-900 border-neutral-800 z-50">
                    <SelectValue placeholder="Select font" />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-900 border-neutral-800 text-white z-50 relative">
                    <SelectItem value="Inter">Clean (Inter)</SelectItem>
                    <SelectItem value="Anton">Display / Bold</SelectItem>
                    <SelectItem value="Playfair">Editorial / Serif</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-4 pb-8 lg:pb-0">
                <div className="flex items-center justify-between">
                  <Label className="text-neutral-400 text-xs font-mono uppercase tracking-wider">Auto-Watermark</Label>
                  <Switch checked={project.settings.hasWatermark} onCheckedChange={(val) => setProject({...project, settings: {...project.settings, hasWatermark: val}})} />
                </div>
                {project.settings.hasWatermark && (
                  <Input 
                    placeholder="e.g. @SlideForge" 
                    value={project.settings.watermarkText}
                    onChange={(e) => setProject({...project, settings: {...project.settings, watermarkText: e.target.value}})}
                    className="bg-neutral-900 border-neutral-800 mt-2" 
                  />
                )}
              </div>
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </div>

      {/* MOBILE BOTTOM NAV */}
      <div className="lg:hidden border-t border-neutral-800 bg-[#141517] flex items-center justify-around p-2 pb-safe shrink-0">
        <button 
          onClick={() => setMobileTab('slides')} 
          className={`flex flex-col items-center p-2 rounded-lg flex-1 transition-colors ${mobileTab === 'slides' ? 'text-orange-400 bg-neutral-800/50' : 'text-neutral-500 hover:text-neutral-300'}`}
        >
          <Layers className="w-5 h-5 mb-1" />
          <span className="text-[10px] uppercase font-mono tracking-wider">Slides</span>
        </button>
        <button 
          onClick={() => setMobileTab('preview')} 
          className={`flex flex-col items-center p-2 rounded-lg flex-1 transition-colors ${mobileTab === 'preview' ? 'text-orange-400 bg-neutral-800/50' : 'text-neutral-500 hover:text-neutral-300'}`}
        >
          <Play className="w-5 h-5 mb-1" />
          <span className="text-[10px] uppercase font-mono tracking-wider">Preview</span>
        </button>
        <button 
          onClick={() => setMobileTab('settings')} 
          className={`flex flex-col items-center p-2 rounded-lg flex-1 transition-colors ${mobileTab === 'settings' ? 'text-orange-400 bg-neutral-800/50' : 'text-neutral-500 hover:text-neutral-300'}`}
        >
          <Settings2 className="w-5 h-5 mb-1" />
          <span className="text-[10px] uppercase font-mono tracking-wider">Settings</span>
        </button>
      </div>

    </div>
  );
}
