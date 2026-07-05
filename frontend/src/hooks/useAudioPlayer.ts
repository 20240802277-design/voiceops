// hooks/useAudioPlayer.ts — Audio playback hook with Web Audio API Voice Clarity Booster

import { useState, useEffect, useRef, useCallback } from 'react';

export interface UseAudioPlayerReturn {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  buffered: number;
  isEnhanced: boolean;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (time: number) => void;
  setVolume: (vol: number) => void;
  toggleEnhance: () => void;
  audioRef: React.RefObject<HTMLAudioElement | null>;
}

export function useAudioPlayer(src: string | null): UseAudioPlayerReturn {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(1);
  const [buffered, setBuffered] = useState(0);
  const [isEnhanced, setIsEnhanced] = useState(false);

  // Web Audio Nodes
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const lowCutRef = useRef<BiquadFilterNode | null>(null);
  const vocalBoostRef = useRef<BiquadFilterNode | null>(null);
  const highShelfRef = useRef<BiquadFilterNode | null>(null);

  // Initialize Web Audio Graph
  const initAudioContext = useCallback(() => {
    if (!audioRef.current || audioCtxRef.current) return;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;

      // Enable CORS for Web Audio processing
      audioRef.current.crossOrigin = 'anonymous';

      const source = ctx.createMediaElementSource(audioRef.current);
      sourceRef.current = source;

      // 1. Low Cut Filter (Highpass) - cut below 120Hz to remove rumble/AC noise
      const lowCut = ctx.createBiquadFilter();
      lowCut.type = 'highpass';
      lowCut.frequency.value = 120;
      lowCutRef.current = lowCut;

      // 2. Vocal Clarity Boost (Peaking) - boost vocal range around 2.5kHz
      const vocalBoost = ctx.createBiquadFilter();
      vocalBoost.type = 'peaking';
      vocalBoost.frequency.value = 2500;
      vocalBoost.Q.value = 1.2;
      vocalBoost.gain.value = isEnhanced ? 6 : 0; // Starts based on toggle
      vocalBoostRef.current = vocalBoost;

      // 3. Crisp Presence Boost (Highshelf) - boost presence above 5kHz
      const highShelf = ctx.createBiquadFilter();
      highShelf.type = 'highshelf';
      highShelf.frequency.value = 5000;
      highShelf.gain.value = isEnhanced ? 3 : 0;
      highShelfRef.current = highShelf;

      // Connect nodes: Source -> LowCut -> VocalBoost -> HighShelf -> Destination
      source.connect(lowCut);
      lowCut.connect(vocalBoost);
      vocalBoost.connect(highShelf);
      highShelf.connect(ctx.destination);
    } catch (e) {
      console.warn('Web Audio API not fully supported or blocked:', e);
    }
  }, [isEnhanced]);

  // Handle active enhancement updates
  useEffect(() => {
    if (vocalBoostRef.current && highShelfRef.current) {
      // Smooth transitions to avoid pops
      const now = audioCtxRef.current?.currentTime || 0;
      vocalBoostRef.current.gain.setTargetAtTime(isEnhanced ? 6 : 0, now, 0.1);
      highShelfRef.current.gain.setTargetAtTime(isEnhanced ? 3 : 0, now, 0.1);
    }
  }, [isEnhanced]);

  useEffect(() => {
    const audio = new Audio();
    audio.crossOrigin = 'anonymous';
    audioRef.current = audio;

    audio.addEventListener('timeupdate', () => setCurrentTime(audio.currentTime));
    audio.addEventListener('durationchange', () => setDuration(audio.duration || 0));
    audio.addEventListener('ended', () => setIsPlaying(false));
    audio.addEventListener('play', () => {
      setIsPlaying(true);
      // Resume AudioContext if suspended (browser security)
      if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }
    });
    audio.addEventListener('pause', () => setIsPlaying(false));
    audio.addEventListener('progress', () => {
      if (audio.buffered.length > 0) {
        setBuffered(audio.buffered.end(audio.buffered.length - 1));
      }
    });

    return () => {
      audio.pause();
      audio.src = '';
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (src) {
      audio.src = src;
      audio.load();
      setCurrentTime(0);
      setDuration(0);
      setIsPlaying(false);
    } else {
      audio.src = '';
    }
  }, [src]);

  const play = useCallback(() => {
    initAudioContext();
    audioRef.current?.play().catch(() => {});
  }, [initAudioContext]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const toggle = useCallback(() => {
    initAudioContext();
    if (audioRef.current?.paused) {
      audioRef.current.play().catch(() => {});
    } else {
      audioRef.current?.pause();
    }
  }, [initAudioContext]);

  const seek = useCallback((time: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  }, []);

  const setVolume = useCallback((vol: number) => {
    if (!audioRef.current) return;
    audioRef.current.volume = vol;
    setVolumeState(vol);
  }, []);

  const toggleEnhance = useCallback(() => {
    initAudioContext();
    setIsEnhanced((prev) => !prev);
  }, [initAudioContext]);

  return {
    isPlaying,
    currentTime,
    duration,
    volume,
    buffered,
    isEnhanced,
    play,
    pause,
    toggle,
    seek,
    setVolume,
    toggleEnhance,
    audioRef,
  };
}
