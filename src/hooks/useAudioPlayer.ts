import { useRef, useState, useEffect, useCallback } from 'react';
import { Howl } from 'howler';

export function useAudioPlayer(url?: string, onEnd?: () => void) {
  const soundRef = useRef<Howl | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolumeState] = useState(0.8);
  const intervalRef = useRef<number | null>(null);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;

  const setVolume = useCallback((v: number) => {
    if (soundRef.current) {
      soundRef.current.volume(v);
    }
    setVolumeState(v);
  }, []);

  useEffect(() => {
    if (!url) return;

    const sound = new Howl({
      src: [url],
      html5: true,
      rate: playbackRate,
      volume: 0.8,
      onload: () => {
        setDuration(sound.duration());
      },
      onplay: () => {
        setIsPlaying(true);
        intervalRef.current = window.setInterval(() => {
          if (soundRef.current) {
            setCurrentTime(soundRef.current.seek() as number);
          }
        }, 250);
      },
      onpause: () => setIsPlaying(false),
      onstop: () => {
        setIsPlaying(false);
        setCurrentTime(0);
      },
      onend: () => {
        setIsPlaying(false);
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        onEndRef.current?.();
      },
    });

    soundRef.current = sound;

    return () => {
      sound.unload();
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [url]);

  useEffect(() => {
    if (soundRef.current) {
      soundRef.current.rate(playbackRate);
    }
  }, [playbackRate]);

  const play = useCallback(() => soundRef.current?.play(), []);
  const pause = useCallback(() => soundRef.current?.pause(), []);
  const seek = useCallback((time: number) => {
    if (soundRef.current) {
      soundRef.current.seek(time);
      setCurrentTime(time);
    }
  }, []);
  const toggle = useCallback(() => {
    if (isPlaying) pause();
    else play();
  }, [isPlaying, play, pause]);

  const formatTime = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  return {
    isPlaying,
    currentTime,
    duration,
    playbackRate,
    setPlaybackRate,
    volume,
    setVolume,
    play,
    pause,
    seek,
    toggle,
    formatTime,
  };
}
