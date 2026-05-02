import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { Project, Slide } from '../types';

export const renderVideo = async (
  project: Project,
  onProgress: (progress: number, stage?: string) => void
): Promise<string> => {
  const ffmpeg = new FFmpeg();

  ffmpeg.on('progress', ({ progress }) => {
    // FFmpeg progress is 0 to 1
    onProgress(Math.max(10, Math.round(10 + progress * 80)), 'Rendering Video');
  });

  onProgress(0, 'Initializing FFmpeg...');

  const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm'
  await ffmpeg.load({
    coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
    wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm')
  });
  
  onProgress(5, 'Preparing assets...');

  const slideDuration = 5; // Default duration
  const inputs: string[] = [];
  const filterSpecs: string[] = [];
  const audioInputs: string[] = [];
  const audioMixSpecs: string[] = [];

  let audioTrackCounter = 0;
  let hasBgMusic = false;

  if (project.settings.musicMood === 'Custom' && project.settings.customMusicUrl) {
    hasBgMusic = true;
    onProgress(5, 'Loading custom background music...');
    await ffmpeg.writeFile('bg_music.mp3', await fetchFile(project.settings.customMusicUrl));
    audioInputs.push('-i', 'bg_music.mp3');
  }

  const getFontStack = (pairing: string) => {
    switch (pairing) {
      case 'Anton': return 'Impact, sans-serif';
      case 'Playfair': return 'Georgia, serif';
      default: return 'system-ui, -apple-system, sans-serif';
    }
  };

  for (let i = 0; i < project.slides.length; i++) {
    onProgress(5 + Math.round((i / project.slides.length) * 5), `Generating Image ${i + 1}/${project.slides.length}...`);
    const slide = project.slides[i];
    const duration = slide.animationParams?.duration || slideDuration;

    // 1. Create a canvas to burn the text onto the background image
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1920;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    // Fill background
    ctx.fillStyle = '#111';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw image
    if (slide.imageUrl) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = slide.imageUrl;
      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve; // Continue on error
      });
      // Cover mode drawing
      const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
      const x = (canvas.width / 2) - (img.width / 2) * scale;
      const y = (canvas.height / 2) - (img.height / 2) * scale;
      ctx.globalAlpha = 0.6; // Opacity 60
      ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
      ctx.globalAlpha = 1.0;
    }

    // Add overlay gradient/darkness
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'white';
    
    if (slide.type === 'hook') {
      ctx.font = `bold 120px ${getFontStack(project.settings.fontPairing)}`;
      
      // Shadow
      ctx.shadowColor = 'black';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 10;
      
      const words = slide.text.split(' ');
      let line = '';
      let y = canvas.height / 2 - 100;
      
      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > 900 && n > 0) {
          ctx.fillText(line, canvas.width / 2, y);
          line = words[n] + ' ';
          y += 140;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, canvas.width / 2, y);
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;

    } else {
      ctx.font = `600 80px ${getFontStack(project.settings.fontPairing)}`;
      ctx.shadowColor = 'black';
      ctx.shadowBlur = 15;
      
      const words = slide.text.split(' ');
      let line = '';
      let y = canvas.height / 2;
      
      for (let n = 0; n < words.length; n++) {
        const testLine = line + words[n] + ' ';
        const metrics = ctx.measureText(testLine);
        if (metrics.width > 900 && n > 0) {
          ctx.fillText(line, canvas.width / 2, y);
          line = words[n] + ' ';
          y += 100;
        } else {
          line = testLine;
        }
      }
      ctx.fillText(line, canvas.width / 2, y);
      ctx.shadowBlur = 0;
    }

    // Draw Watermark
    if (project.settings.hasWatermark && project.settings.watermarkText) {
      ctx.globalAlpha = 0.6;
      ctx.font = '40px monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = 'white';
      ctx.shadowColor = 'black';
      ctx.shadowBlur = 10;
      ctx.fillText(project.settings.watermarkText, canvas.width - 40, canvas.height - 300); // Placed above TikTok UI safe zone
      ctx.globalAlpha = 1.0;
      ctx.shadowBlur = 0;
    }

    // Export to JPEG
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    const fileName = `slide_${i}.jpg`;
    
    await ffmpeg.writeFile(fileName, await fetchFile(dataUrl));

    // Calculate start time
    const prevDuration = project.slides.slice(0, i).reduce((acc, s) => acc + (s.animationParams?.duration || slideDuration), 0);
    
    inputs.push(`-loop`, `1`, `-t`, `${duration}`, `-i`, fileName);
    
    // Zoompan filter physics
    let pan = 'x=iw/2-(iw/zoom/2):y=ih/2-(ih/zoom/2)';
    let zoom = 'min(zoom+0.0015,1.5)';
    
    switch (slide.animationParams?.preset) {
      case 'parallax':
        pan = 'x=x+1'; // Drift left
        zoom = '1.15'; // Static zoom
        break;
      case 'pulse':
        pan = 'x=iw/2-(iw/zoom/2):y=ih/2-(ih/zoom/2)';
        zoom = `min(zoom+0.003,1.08)`;
        break;
      case 'cinematic-reveal':
        pan = 'x=iw/2-(iw/zoom/2):y=ih/2-(ih/zoom/2)';
        zoom = 'max(1.3-(on*0.005),1)'; // Start zoomed in, zoom out
        break;
      case 'soft-float':
        pan = 'x=iw/2-(iw/zoom/2):y=y-1'; // Drift up
        zoom = '1.1';
        break;
      case 'ken-burns':
      default:
        pan = 'x=x-1:y=y-0.5'; // Drift right and up slowly
        zoom = '1';
        break;
    }

    filterSpecs.push(`[${i}:v]scale=1080:1920,zoompan=z='${zoom}':x='${pan}':d=${duration * 30}:s=1080x1920,fade=t=out:st=${duration - 0.5}:d=0.5[v${i}];`);

    // Audio tracking
    if (slide.audioUrl) {
      const audioFileName = `audio_${i}.wav`;
      await ffmpeg.writeFile(audioFileName, await fetchFile(slide.audioUrl));
      audioInputs.push(`-i`, audioFileName);
      // Delay audio to match slide start time
      const audioIndex = project.slides.length + (hasBgMusic ? 1 : 0) + audioTrackCounter;
      audioMixSpecs.push(`[${audioIndex}:a]adelay=${prevDuration * 1000}|${prevDuration * 1000}[a${i}];`);
      audioTrackCounter++;
    }
  }

  // Combine video streams
  const concatSpec = project.slides.map((_, i) => `[v${i}]`).join('') + `concat=n=${project.slides.length}:v=1:a=0[outv];`;
  
  // Combine audio streams if present
  let finalAudioSpec = '';
  const totalAudioTracks = audioTrackCounter + (hasBgMusic ? 1 : 0);
  
  if (totalAudioTracks > 0) {
    let amixInputs = '';
    if (hasBgMusic) {
      const bgAudioIndex = project.slides.length;
      filterSpecs.push(`[${bgAudioIndex}:a]volume=0.2[bg];`);
      amixInputs += '[bg]';
    }
    
    amixInputs += project.slides.map((s, i) => s.audioUrl ? `[a${i}]` : '').join('');
    finalAudioSpec = `${audioMixSpecs.join('')} ${amixInputs}amix=inputs=${totalAudioTracks}:duration=longest[outa]`;
  }

  const filterComplex = [...filterSpecs, concatSpec, finalAudioSpec].filter(Boolean).join(' ');

  const ffmpegArgs = [
    ...inputs,
    ...audioInputs,
    '-filter_complex', filterComplex,
    '-map', '[outv]'
  ];

  if (totalAudioTracks > 0) {
    ffmpegArgs.push('-map', '[outa]');
  }

  ffmpegArgs.push(
    '-c:v', 'libx264',
    '-preset', 'ultrafast', // Fast encoding
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-shortest',
    'output.mp4'
  );

  onProgress(10, 'Running main FFmpeg task... (this may take a while)'); // Start processing
  
  await ffmpeg.exec(ffmpegArgs);

  onProgress(95, 'Saving video file...');

  const data = await ffmpeg.readFile('output.mp4');
  const buffer = data as Uint8Array;
  const blob = new Blob([buffer.buffer], { type: 'video/mp4' });
  const url = URL.createObjectURL(blob);
  
  onProgress(100, 'Done');
  return url;
};
