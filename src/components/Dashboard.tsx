import React, { useState } from 'react';
import { niches, Niche } from '../lib/data';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './ui/card';
import { Button } from './ui/button';
import { Sparkles, ArrowRight, TrendingUp, Play } from 'lucide-react';

interface DashboardProps {
  onSelectNiche: (niche: string) => void;
  onManualMode: () => void;
}

export function Dashboard({ onSelectNiche, onManualMode }: DashboardProps) {
  const [search, setSearch] = useState("");

  const filtered = niches.filter((n: Niche) => n.title.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12">
      <header className="mb-8 md:mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-white mb-2 flex items-center gap-2">
            SlideForge Studio
            <div className="bg-orange-500/10 text-orange-400 text-xs px-2 py-1 rounded-full border border-orange-500/20 font-mono tracking-wider ml-2">PRO</div>
          </h1>
          <p className="text-neutral-400 text-sm md:text-base">Fully Automated Carousel Slide Generator for YouTube Shorts & TikTok.</p>
        </div>
        <div className="flex gap-4">
          <Button variant="outline" className="border-neutral-800 text-neutral-300 hover:bg-neutral-800 w-full md:w-auto" onClick={onManualMode}>
            <Play className="w-4 h-4 mr-2" />
            Manual Scratch Mode
          </Button>
        </div>
      </header>

      <div className="mb-8">
        <div className="relative w-full max-w-xl">
          <input 
            type="text" 
            placeholder="Search niches or type a custom topic to generate..." 
            className="w-full bg-neutral-900 border border-neutral-800 rounded-lg pl-4 pr-32 py-3 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-neutral-600 transition-colors"
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && search.trim()) {
                onSelectNiche(search.trim());
              }
            }}
          />
          {search.trim() && (
            <div className="absolute right-2 top-1/2 -translate-y-1/2">
              <Button size="sm" className="h-8 bg-orange-600 hover:bg-orange-700 text-white" onClick={() => onSelectNiche(search.trim())}>
                <Sparkles className="w-3.5 h-3.5 mr-1" />
                Generate
              </Button>
            </div>
          )}
        </div>
      </div>

      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
          {filtered.map((niche, i) => (
            <Card key={niche.title} className="bg-neutral-900/50 border-neutral-800 hover:border-neutral-600 transition-all cursor-pointer group flex flex-col hover:shadow-[0_0_30px_rgba(255,255,255,0.02)]" onClick={() => onSelectNiche(niche.title)}>
              <div className="aspect-video w-full overflow-hidden bg-neutral-950 relative rounded-t-xl border-b border-neutral-800">
                <img src={niche.imageUrl} alt={niche.title} className="w-full h-full object-cover opacity-60 group-hover:opacity-80 transition-opacity" />
                <div className={`absolute inset-0 opacity-40 mix-blend-overlay ${i % 3 === 0 ? 'bg-gradient-to-br from-indigo-500 via-purple-500 to-orange-500' : i % 3 === 1 ? 'bg-gradient-to-br from-emerald-500 to-teal-900' : 'bg-gradient-to-br from-rose-500 to-red-900'}`} />
                <div className="absolute top-2 right-2">
                  {i < 3 && <div className="bg-neutral-950/80 backdrop-blur text-xs px-2 py-1 rounded text-orange-400 font-mono flex items-center gap-1 border border-neutral-800"><TrendingUp className="w-3 h-3" /> TRENDING</div>}
                </div>
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 backdrop-blur-sm">
                  <Button variant="secondary" size="sm" className="bg-white text-black hover:bg-neutral-200">
                    <Sparkles className="w-3 h-3 mr-2" />
                    Auto-Generate
                  </Button>
                </div>
              </div>
              <CardHeader className="flex-1 p-4 md:pb-4">
                <CardTitle className="text-neutral-200 text-base md:text-lg">{niche.title}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>
      ) : (
        <div className="w-full py-16 flex flex-col items-center justify-center text-center border border-dashed border-neutral-800 rounded-xl bg-neutral-900/20">
          <Sparkles className="w-12 h-12 text-orange-500 mb-4 opacity-80" />
          <h3 className="text-xl font-medium text-white mb-2">Create Custom Niche</h3>
          <p className="text-neutral-400 max-w-md mx-auto mb-6">
            We don't have a preset for "{search}", but our AI can generate a complete slide deck about this topic anyway.
          </p>
          <Button className="bg-white text-black hover:bg-neutral-200 font-medium" onClick={() => onSelectNiche(search.trim())}>
            Generate "{search}"
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      )}
    </div>
  );
}
