import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Headphones,
  Play,
  Pause,
  RotateCcw,
  FastForward,
  Volume2,
  ListMusic,
  History,
  TrendingUp,
  Search,
  Filter,
  CheckCircle2
} from "lucide-react";
import { useLearningStore } from "@/src/store/useLearningStore";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { useAudioPlayer } from "@/src/hooks/useAudioPlayer";

interface ListeningTrack {
  id: string;
  title: string;
  audioUrl: string;
  level: string;
  durationSeconds: number;
  transcript?: string;
  articleId?: string;
}

function formatDuration(seconds: number): string {
  if (!seconds) return "--:--";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function ListeningView() {
  const { totalListeningHours } = useLearningStore();
  const [tracks, setTracks] = useState<ListeningTrack[]>([]);
  const [activeTrack, setActiveTrack] = useState<ListeningTrack | null>(null);
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  const filteredTracks = tracks.filter(t => levelFilter === "all" || t.level === levelFilter);

  const handleTrackEnd = useCallback(() => {
    if (!activeTrack) return;
    const idx = filteredTracks.findIndex(t => t.id === activeTrack.id);
    if (idx >= 0 && idx < filteredTracks.length - 1) {
      setActiveTrack(filteredTracks[idx + 1]);
    }
  }, [activeTrack, filteredTracks]);

  const { isPlaying, currentTime, duration, toggle, seek, formatTime, volume, setVolume, playbackRate, setPlaybackRate } = useAudioPlayer(activeTrack?.audioUrl, handleTrackEnd);

  useEffect(() => {
    setLoading(true);
    api.getListeningTracks()
      .then((data: ListeningTrack[]) => {
        setTracks(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="max-w-7xl mx-auto px-8 py-10 space-y-12">
      <header className="flex flex-col md:flex-row justify-between items-end gap-6">
        <div className="space-y-2">
          <h1 className="text-4xl font-extrabold tracking-tight">听力档案</h1>
          <p className="text-muted-foreground max-w-2xl">
            The Auditory Sanctum. 纯听内化是修行的核心。闭上双眼，让声音在意识中构筑世界。
          </p>
        </div>
        <div className="bg-secondary/50 px-6 py-4 rounded-2xl border border-white/5 flex items-center gap-6">
          <div className="flex flex-col">
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">总修行时长</span>
            <span className="text-2xl font-black text-primary tracking-tighter">{Math.floor(totalListeningHours)}h</span>
          </div>
          <div className="w-px h-8 bg-white/10" />
          <div className="flex flex-col">
            <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">音频总数</span>
            <span className="text-2xl font-black text-foreground tracking-tighter">{tracks.length}</span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Player & Track List */}
        <div className="lg:col-span-8 space-y-8">
          <AnimatePresence mode="wait">
            {activeTrack ? (
              <motion.div
                key="player"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-card rounded-3xl p-8 border border-primary/20 shadow-2xl relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent pointer-events-none" />

                <div className="flex flex-col md:flex-row gap-8 items-center relative z-10">
                  <div className="w-48 h-48 rounded-2xl overflow-hidden shadow-2xl border border-white/10 shrink-0 bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                    <Headphones className="w-20 h-20 text-primary/40" />
                  </div>

                  <div className="flex-grow space-y-6 w-full text-center md:text-left">
                    <div>
                      <Badge variant="outline" className="mb-2 border-primary/30 text-primary text-[10px] font-bold uppercase tracking-widest">
                        {activeTrack.level}
                      </Badge>
                      <h2 className="text-3xl font-black tracking-tight text-glow">{activeTrack.title}</h2>
                    </div>

                    <div className="space-y-2">
                      <Slider
                        value={[progress]}
                        onValueChange={(v) => seek((v[0] / 100) * duration)}
                        max={100}
                        step={0.5}
                        className="cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                        <span>{formatTime(currentTime)}</span>
                        <span>{formatTime(duration)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-center md:justify-start gap-6">
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary" onClick={() => seek(Math.max(0, currentTime - 10))}>
                        <RotateCcw className="w-5 h-5" />
                      </Button>
                      <Button
                        onClick={toggle}
                        className="w-14 h-14 rounded-full tonal-gradient flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all border-none"
                      >
                        {isPlaying ? <Pause className="w-6 h-6 fill-current" /> : <Play className="w-6 h-6 fill-current ml-1" />}
                      </Button>
                      <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary" onClick={() => seek(Math.min(duration, currentTime + 10))}>
                        <FastForward className="w-5 h-5" />
                      </Button>
                      <div className="hidden md:flex items-center gap-3 ml-4">
                        <Volume2 className="w-4 h-4 text-muted-foreground" />
                        <Slider
                          value={[volume * 100]}
                          onValueChange={(v) => setVolume(v[0] / 100)}
                          max={100}
                          className="w-24"
                        />
                      </div>
                    </div>
                    <div className="flex justify-center gap-2 mt-2">
                      {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0].map(rate => (
                        <button key={rate} onClick={() => setPlaybackRate(rate)}
                          className={`px-2 py-1 rounded text-xs font-semibold transition-all ${playbackRate === rate ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>
                          {rate}x
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="bg-card rounded-3xl p-12 border border-white/5 flex flex-col items-center justify-center text-center space-y-6 min-h-[300px]">
                <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center">
                  <Headphones className="w-10 h-10 text-muted-foreground" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-bold">选择一段音频开始修行</h3>
                  <p className="text-muted-foreground text-sm max-w-xs mx-auto">
                    从下方的档案库中挑选适合你当前等级的素材进行纯听练习。
                  </p>
                </div>
              </div>
            )}
          </AnimatePresence>

          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                音频档案
              </h3>
              <div className="flex gap-2">
                {["all", "A1", "A2", "B1", "B2"].map((l) => (
                  <button
                    key={l}
                    onClick={() => setLevelFilter(l)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${levelFilter === l ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}
                  >
                    {l === "all" ? "全部" : l}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="text-center py-12 text-muted-foreground">加载中...</div>
            ) : filteredTracks.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground space-y-3">
                <Headphones className="w-10 h-10 mx-auto opacity-30" />
                <p>暂无音频内容，生成文章时将自动创建听力素材</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredTracks.map((track) => (
                  <motion.div
                    key={track.id}
                    whileHover={{ y: -4 }}
                    onClick={() => setActiveTrack(track)}
                    className={`p-4 rounded-2xl border transition-all cursor-pointer flex gap-4 items-center group ${
                      activeTrack?.id === track.id
                        ? "bg-primary/10 border-primary/30"
                        : "bg-card border-white/5 hover:bg-accent/30"
                    }`}
                  >
                    <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shrink-0">
                      <Headphones className="w-8 h-8 text-primary/40" />
                    </div>
                    <div className="flex-grow min-w-0">
                      <div className="flex justify-between items-start">
                        <h4 className="font-bold text-sm truncate group-hover:text-primary transition-colors">{track.title}</h4>
                        <span className="text-[10px] font-bold text-primary ml-2 shrink-0">{track.level}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-muted-foreground">{formatDuration(track.durationSeconds)}</span>
                        {track.articleId && (
                          <>
                            <span className="text-[10px] text-muted-foreground">·</span>
                            <span className="text-[10px] text-muted-foreground">文章音频</span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                      activeTrack?.id === track.id ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground group-hover:bg-primary/20 group-hover:text-primary"
                    }`}>
                      {activeTrack?.id === track.id && isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Sidebar */}
        <div className="lg:col-span-4 space-y-8">
          <div className="bg-card rounded-3xl p-6 border border-white/5 space-y-6">
            <h3 className="text-xs font-black uppercase tracking-widest text-primary flex items-center gap-2">
              <ListMusic className="w-4 h-4" />
              播放列表
            </h3>
            <div className="space-y-4">
              {filteredTracks.slice(0, 5).map((track, i) => (
                <div
                  key={track.id}
                  className="flex items-center gap-3 group cursor-pointer"
                  onClick={() => setActiveTrack(track)}
                >
                  <span className="text-[10px] font-mono text-muted-foreground w-4">{i + 1}</span>
                  <div className="flex-grow">
                    <p className={`text-xs font-bold transition-colors ${activeTrack?.id === track.id ? "text-primary" : "group-hover:text-primary"}`}>{track.title}</p>
                    <p className="text-[10px] text-muted-foreground">{track.level} · {formatDuration(track.durationSeconds)}</p>
                  </div>
                </div>
              ))}
              {filteredTracks.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-4">暂无音频</p>
              )}
            </div>
          </div>

          <div className="bg-primary/5 border border-primary/10 rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-primary">
              <CheckCircle2 className="w-5 h-5" />
              <h4 className="text-sm font-bold">修行建议</h4>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              在纯听阶段，不要试图翻译。让声音直接在大脑中产生意象。如果遇到听不懂的部分，不要停下，继续感受语流的节奏。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
