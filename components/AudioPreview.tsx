
import React, { useRef, useState, useEffect } from 'react';
import { decodeAudioData } from '../services/gemini';

interface AudioPreviewProps {
  pcmData: Uint8Array;
}

const AudioPreview: React.FC<AudioPreviewProps> = ({ pcmData }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);

  const togglePlay = async () => {
    if (isPlaying) {
      sourceRef.current?.stop();
      setIsPlaying(false);
      return;
    }

    if (!audioContextRef.current) {
      // Standard output sample rate for Gemini TTS is 24000
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }

    const ctx = audioContextRef.current;
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    // Pass sampleRate and numChannels to match updated signature following guidelines
    const buffer = await decodeAudioData(pcmData, ctx, 24000, 1);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.onended = () => setIsPlaying(false);
    
    sourceRef.current = source;
    source.start();
    setIsPlaying(true);
  };

  return (
    <button 
      onClick={togglePlay}
      className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
        isPlaying ? 'bg-red-100 text-red-600 hover:bg-red-200' : 'bg-yellow-500/20 text-yellow-500 hover:bg-yellow-500/30'
      }`}
    >
      {isPlaying ? (
        <>
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
          Arrêter Narration
        </>
      ) : (
        <>
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" /></svg>
          Écouter Narration
        </>
      )}
    </button>
  );
};

export default AudioPreview;
