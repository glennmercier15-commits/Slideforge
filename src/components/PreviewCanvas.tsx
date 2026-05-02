import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Slide, ProjectSettings } from '../types';

interface PreviewCanvasProps {
  slide: Slide;
  isPlaying: boolean;
  settings: ProjectSettings;
}

export function PreviewCanvas({ slide, isPlaying, settings }: PreviewCanvasProps) {
  // Use a reliable placeholder based on the image prompt or fallback
  const bgImage = slide.imageUrl || `https://images.unsplash.com/photo-[INSERT_ID]?q=80&w=1080&h=1920&fit=crop`; // We will use a reliable colored background for the mockup to prevent 404s since we don't have real IDs dynamically.

  const getFontFamily = () => {
    switch (settings.fontPairing) {
      case 'Anton': return 'font-mono uppercase tracking-tighter';
      case 'Playfair': return 'font-serif';
      default: return 'font-sans';
    }
  };

  const isHook = slide.type === 'hook';

  // Map mood to a royalty-free track placeholder or empty if not playing
  const getMusicUrl = (mood: string) => {
    switch (mood) {
      case 'Custom': return settings.customMusicUrl || '';
      case 'Lo-Fi': return 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3';
      case 'Cinematic': return 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3';
      case 'Upbeat': return 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3';
      case 'Worship': return 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3';
      default: return 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3'; // Ambient
    }
  };

  const getBgAnimationVariants = (preset: string = 'ken-burns') => {
    switch (preset) {
      case 'ken-burns':
        return {
          initial: { scale: 1.2, x: 0, y: 0, filter: 'blur(0px)', opacity: 1 },
          animate: { scale: 1, x: -20, y: -10, filter: 'blur(0px)', opacity: 1 }
        };
      case 'parallax':
        return {
          initial: { scale: 1.15, x: 30, y: 0, filter: 'blur(0px)', opacity: 1 },
          animate: { scale: 1.15, x: -30, y: 0, filter: 'blur(0px)', opacity: 1 }
        };
      case 'pulse':
        return {
          initial: { scale: 1, x: 0, y: 0, filter: 'blur(0px)', opacity: 1 },
          animate: { scale: 1.08, x: 0, y: 0, filter: 'blur(0px)', opacity: 1 }
        };
      case 'cinematic-reveal':
        return {
          initial: { scale: 1.3, x: 0, y: 0, filter: 'blur(20px)', opacity: 0.4 },
          animate: { scale: 1, x: 0, y: 0, filter: 'blur(0px)', opacity: 1 }
        };
      case 'soft-float':
        return {
          initial: { scale: 1.1, x: 0, y: 15, filter: 'blur(0px)', opacity: 1 },
          animate: { scale: 1.1, x: 0, y: -15, filter: 'blur(0px)', opacity: 1 }
        };
      default:
        return {
          initial: { scale: 1.1, x: 0, y: 0, filter: 'blur(0px)', opacity: 1 },
          animate: { scale: 1, x: 0, y: 0, filter: 'blur(0px)', opacity: 1 }
        };
    }
  };

  const bgAnim = getBgAnimationVariants(slide.animationParams?.preset);

  // Enhanced text animation variants
  const getTextAnimationVariants = (preset: string = 'fade-up') => {
    switch (preset) {
      case 'fade-up':
        return {
          initial: { opacity: 0, y: 30, filter: 'blur(10px)' },
          animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
          transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] }
        };
      case 'slide-left':
        return {
          initial: { opacity: 0, x: 60 },
          animate: { opacity: 1, x: 0 },
          transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] }
        };
      case 'pop-in':
        return {
          initial: { opacity: 0, scale: 0.5 },
          animate: { opacity: 1, scale: 1 },
          transition: { duration: 0.6, ease: [0.175, 0.885, 0.32, 1.275] }
        };
      case 'blur-reveal':
        return {
          initial: { opacity: 0, filter: 'blur(30px)', scale: 0.9 },
          animate: { opacity: 1, filter: 'blur(0px)', scale: 1 },
          transition: { duration: 1, ease: [0.16, 1, 0.3, 1] }
        };
      case 'typewriter':
        // For typewriter, we use a different approach with auto-staggering if we split the text
        return {
          initial: { opacity: 1 },
          animate: { opacity: 1 },
          transition: { duration: 0.1 }
        };
      default:
        return {
          initial: { opacity: 0, y: 20 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.6 }
        };
    }
  };

  const textAnimPreset = slide.textAnimationParams?.preset || 'fade-up';
  const textAnim = getTextAnimationVariants(textAnimPreset);

  const containerVariants = {
    hidden: textAnim.initial,
    visible: {
      ...textAnim.animate,
      transition: textAnim.transition
    }
  };

  const childVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1 }
  };

  return (
    <div className="w-full h-full bg-[#111] relative overflow-hidden flex flex-col shadow-inner">
      {/* Audio Players */}
      {isPlaying && (
        <>
          <audio src={getMusicUrl(settings.musicMood)} autoPlay loop />
          {slide.audioUrl && <audio src={slide.audioUrl} autoPlay />}
        </>
      )}

      {/* Background Layer with Animation */}
      <AnimatePresence mode="wait">
        <motion.div
          key={slide.id + (isPlaying ? '-playing' : '-paused') + (slide.animationParams?.preset || '')}
          initial={bgAnim.initial}
          animate={isPlaying ? bgAnim.animate : bgAnim.initial}
          transition={{ 
            duration: slide.animationParams?.duration || 5, 
            ease: slide.animationParams?.preset === 'pulse' ? 'easeInOut' : 
                  slide.animationParams?.preset === 'cinematic-reveal' ? 'easeOut' : 
                  'linear' 
          }}
          className="absolute inset-0 bg-neutral-900 object-cover"
        >
           {/* Fallback pattern gradient if no real image */}
           <div className={`absolute inset-0 bg-gradient-to-br ${isHook ? 'from-orange-900/40 via-red-900/40 to-black' : 'from-indigo-900/40 via-purple-900/40 to-black'}`} />
           
           {slide.imageUrl ? (
              <img src={slide.imageUrl} className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-overlay" />
           ) : (
              <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=1080&h=1920&fit=crop')] bg-cover bg-center opacity-40 mix-blend-overlay" />
           )}
           <div className="absolute inset-0 bg-black/40" />
        </motion.div>
      </AnimatePresence>

      {/* Safe Zones Indicators - hidden during play */}
      {!isPlaying && (
        <>
          <div className="absolute top-0 inset-x-0 h-[15%] border-b border-dashed border-red-500/30 bg-red-500/10 flex items-start justify-center pt-2">
             <span className="text-[10px] text-red-400 font-mono uppercase tracking-widest">TikTok Top Safe Zone</span>
          </div>
          <div className="absolute bottom-0 inset-x-0 h-[20%] border-t border-dashed border-red-500/30 bg-red-500/10 flex items-end justify-center pb-2">
             <span className="text-[10px] text-red-400 font-mono uppercase tracking-widest">TikTok UI Safe Zone</span>
          </div>
        </>
      )}

      {/* Text Layer */}
      <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center z-10 pointer-events-none pb-[10%]">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide.id + slide.text + (isPlaying ? '-playing' : '-paused') + textAnimPreset}
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="flex flex-col items-center justify-center"
          >
            {isHook ? (
              <h2 className={`text-4xl sm:text-5xl font-bold text-white leading-[1.1] drop-shadow-xl ${getFontFamily()}`}>
                <span className="bg-black/60 px-2 py-1 leading-snug box-decoration-clone">
                  {textAnimPreset === 'typewriter' ? (
                    slide.text.split("").map((char, index) => (
                      <motion.span
                        key={index}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ 
                          duration: 0.05, 
                          delay: index * 0.05,
                          ease: "linear"
                        }}
                      >
                        {char}
                      </motion.span>
                    ))
                  ) : (
                    slide.text
                  )}
                </span>
              </h2>
            ) : (
              <h3 className={`text-2xl sm:text-3xl font-medium text-white shadow-black drop-shadow-2xl ${getFontFamily()}`}>
                {textAnimPreset === 'typewriter' ? (
                  slide.text.split("").map((char, index) => (
                    <motion.span
                      key={index}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ 
                        duration: 0.05, 
                        delay: index * 0.03,
                        ease: "linear"
                      }}
                    >
                      {char}
                    </motion.span>
                  ))
                ) : (
                  slide.text
                )}
              </h3>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Watermark */}
      {settings.hasWatermark && settings.watermarkText && (
         <div className="absolute bottom-[22%] right-4 z-20 opacity-60">
            <span className="bg-black/50 backdrop-blur px-2 py-1 rounded text-xs font-mono text-white/80">
              {settings.watermarkText}
            </span>
         </div>
      )}
    </div>
  );
}
