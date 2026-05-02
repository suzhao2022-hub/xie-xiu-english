import { useState, useEffect, useRef, type MouseEvent } from "react";
import { motion } from "motion/react";
import { Play, Pause, RotateCcw, FastForward, CheckCircle2, Headphones, Lightbulb, ArrowRight, ArrowLeft, Plus, Mic, MicOff, Volume2 } from "lucide-react";
import { useLearningStore, type Article } from "@/src/store/useLearningStore";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { useAudioPlayer } from "@/src/hooks/useAudioPlayer";
import { api } from "@/src/lib/api";

// Word Popup Component
function WordPopup({ word, position, onClose, onAdd, existingMeaning }: {
  word: string;
  position: { x: number; y: number };
  onClose: () => void;
  onAdd: (meaning: string) => void;
  existingMeaning?: string;
}) {
  const [meaning, setMeaning] = useState(existingMeaning || "");
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    if (!meaning.trim()) return;
    onAdd(meaning.trim());
    setAdded(true);
    setTimeout(onClose, 800);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -5, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed z-50 bg-card border border-primary/20 rounded-xl p-4 shadow-2xl min-w-[220px]"
      style={{ left: Math.min(position.x, window.innerWidth - 240), top: position.y + 8 }}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-lg font-bold text-primary">{word}</span>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground text-xs">✕</button>
        </div>
        {existingMeaning ? (
          <div>
            <p className="text-sm text-muted-foreground">已有释义:</p>
            <p className="text-sm font-medium">{existingMeaning}</p>
            <p className="text-xs text-green-400 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> 已收录
            </p>
          </div>
        ) : added ? (
          <p className="text-sm text-green-400 flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" /> 已添加到单词本
          </p>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">输入中文意思添加到单词本:</p>
            <div className="flex gap-2">
              <Input
                value={meaning}
                onChange={(e) => setMeaning(e.target.value)}
                placeholder="中文意思"
                className="h-8 text-sm bg-background border-white/10"
                autoFocus
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              />
              <Button size="sm" onClick={handleAdd} disabled={!meaning.trim()} className="h-8 px-3 tonal-gradient border-none">
                <Plus className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

// Speaking Practice Component
function SpeakingPractice({ article }: { article: Article }) {
  const [sentences, setSentences] = useState<string[]>([]);
  const [currentSentenceIdx, setCurrentSentenceIdx] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const recordingAudioRef = useRef<HTMLAudioElement | null>(null);

  // TTS audio for current sentence (use article audio as reference)
  const { isPlaying: isModelPlaying, toggle: toggleModel, formatTime } = useAudioPlayer(article.audioUrl);

  useEffect(() => {
    // Split article text into sentences
    const allText = article.pages.map(p => p.text).join(' ');
    const sents = allText.match(/[^.!?]+[.!?]+/g) || [allText];
    setSentences(sents.map(s => s.trim()).filter(Boolean));
  }, [article]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const url = URL.createObjectURL(blob);
        setRecordingUrl(url);
        stream.getTracks().forEach(t => t.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingDuration(0);
      setRecordingUrl(null);

      timerRef.current = window.setInterval(() => {
        setRecordingDuration(d => d + 1);
      }, 1000);
    } catch (err) {
      console.error('Microphone access denied:', err);
      alert('无法访问麦克风，请检查浏览器权限设置');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const playRecording = () => {
    if (recordingUrl) {
      if (recordingAudioRef.current) {
        recordingAudioRef.current.pause();
      }
      const audio = new Audio(recordingUrl);
      recordingAudioRef.current = audio;
      audio.play();
    }
  };

  const formatRecDuration = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  if (sentences.length === 0) return null;

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-bold flex items-center gap-2">
        <Mic className="w-5 h-5 text-primary" />
        口语跟读练习
      </h3>

      <div className="bg-card rounded-xl p-6 border border-white/5 space-y-6">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground uppercase tracking-widest">
            句子 {currentSentenceIdx + 1} / {sentences.length}
          </span>
          <Progress value={((currentSentenceIdx + 1) / sentences.length) * 100} className="h-1 flex-1 ml-4" />
        </div>

        <div className="bg-secondary/30 rounded-xl p-6 text-center">
          <p className="text-xl md:text-2xl font-bold leading-relaxed">{sentences[currentSentenceIdx]}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Play model audio */}
          <div className="bg-secondary/30 rounded-xl p-4 space-y-3 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-widest">原音</p>
            <Button
              onClick={toggleModel}
              className="w-12 h-12 rounded-full tonal-gradient border-none"
            >
              {isModelPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </Button>
            <p className="text-xs text-muted-foreground">播放标准发音</p>
          </div>

          {/* Record */}
          <div className="bg-secondary/30 rounded-xl p-4 space-y-3 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-widest">录音</p>
            <Button
              onClick={isRecording ? stopRecording : startRecording}
              className={`w-12 h-12 rounded-full border-none ${isRecording ? "bg-red-500 hover:bg-red-600 animate-pulse" : "tonal-gradient"}`}
            >
              {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </Button>
            {isRecording ? (
              <p className="text-xs text-red-400">录音中... {formatRecDuration(recordingDuration)}</p>
            ) : (
              <p className="text-xs text-muted-foreground">点击开始录音</p>
            )}
          </div>

          {/* Play recording */}
          <div className="bg-secondary/30 rounded-xl p-4 space-y-3 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-widest">回放</p>
            <Button
              onClick={playRecording}
              disabled={!recordingUrl}
              className="w-12 h-12 rounded-full bg-green-500/20 text-green-400 hover:bg-green-500/30 border-none disabled:opacity-30"
            >
              <Volume2 className="w-5 h-5" />
            </Button>
            <p className="text-xs text-muted-foreground">{recordingUrl ? "播放我的录音" : "先录音再回放"}</p>
          </div>
        </div>

        <div className="flex justify-between">
          <Button
            variant="ghost"
            disabled={currentSentenceIdx === 0}
            onClick={() => {
              setCurrentSentenceIdx(i => i - 1);
              setRecordingUrl(null);
            }}
            className="text-muted-foreground"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            上一句
          </Button>
          <Button
            variant="ghost"
            disabled={currentSentenceIdx === sentences.length - 1}
            onClick={() => {
              setCurrentSentenceIdx(i => i + 1);
              setRecordingUrl(null);
            }}
            className="text-muted-foreground"
          >
            下一句
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ArticleReader({ articleId, onBack, isLoggedIn, onRequireLogin }: { articleId: string; onBack?: () => void; isLoggedIn?: boolean; onRequireLogin?: () => boolean }) {
  const [article, setArticle] = useState<Article | null>(null);
  const [currentStep, setCurrentStep] = useState(1);
  const [listenCount, setListenCount] = useState(0);
  const [showTranslation, setShowTranslation] = useState(() => localStorage.getItem('show_translation') === 'true');

  const toggleTranslation = () => {
    const next = !showTranslation;
    setShowTranslation(next);
    localStorage.setItem('show_translation', String(next));
  };

  // Word click state
  const [selectedWord, setSelectedWord] = useState<{ word: string; x: number; y: number } | null>(null);
  const words = useLearningStore(s => s.words);

  // Total steps: 4 original + speaking practice (step 5)
  const totalSteps = 5;

  useEffect(() => {
    api.getArticle(articleId).then((data) => {
      setArticle(data);
      setCurrentStep(data.currentStep || 1);
    }).catch(console.error);
  }, [articleId]);

  const { isPlaying, currentTime, duration, playbackRate, setPlaybackRate, toggle, seek, formatTime } = useAudioPlayer(article?.audioUrl);

  if (!article) return <div className="text-muted-foreground p-8">加载中...</div>;

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleNextStep = async () => {
    if (onRequireLogin && !onRequireLogin()) return;
    if (currentStep < totalSteps) {
      const next = currentStep + 1;
      setCurrentStep(next);
      // Persist steps 1-5 to backend
      if (next <= 5) {
        try {
          await api.updateArticleStep(article.id, next);
        } catch (err) {
          console.error(err);
        }
      }
      if (next === 3 || next === 4) setListenCount(0);
    }
  };

  const handleTogglePlay = () => {
    toggle();
    if (isPlaying) {
      if (duration > 0 && currentTime / duration > 0.9) {
        setListenCount(c => c + 1);
      }
    }
  };

  const handleWordClick = (e: MouseEvent, word: string) => {
    const cleanWord = word.replace(/[^a-zA-Z'-]/g, '').toLowerCase();
    if (!cleanWord || cleanWord.length < 2) return;

    const existing = words.find(w => w.english.toLowerCase() === cleanWord);
    setSelectedWord({
      word: cleanWord,
      x: e.clientX,
      y: e.clientY,
    });
  };

  const handleAddWord = async (meaning: string) => {
    if (!selectedWord) return;
    if (onRequireLogin && !onRequireLogin()) return;
    try {
      await api.addWord({ english: selectedWord.word, chinese: meaning, level: article.level || 'A1' });
      // Refresh words
      const updated = await api.getWords();
      useLearningStore.getState().setWords(updated);
    } catch (err) {
      console.error(err);
    }
  };

  const existingWord = selectedWord ? words.find(w => w.english.toLowerCase() === selectedWord.word) : undefined;

  const renderClickableText = (text: string, isHighlighted: boolean) => {
    return text.split(/(\s+)/).map((token, i) => {
      if (/^\s+$/.test(token)) return <span key={i}>{token}</span>;
      return (
        <span
          key={i}
          className="cursor-pointer hover:bg-yellow-500/20 hover:underline rounded px-0.5 transition-colors"
          onClick={(e) => handleWordClick(e, token)}
        >
          {token}
        </span>
      );
    });
  };

  const stepLabels = ["理解阅读", "通读全文", "边听边读", "纯听内化", "口语跟读"];

  return (
    <main className="max-w-6xl mx-auto px-6 py-8 md:py-12 relative">
      {/* Word popup portal */}
      {selectedWord && (
        <WordPopup
          word={selectedWord.word}
          position={{ x: selectedWord.x, y: selectedWord.y }}
          onClose={() => setSelectedWord(null)}
          onAdd={handleAddWord}
          existingMeaning={existingWord?.chinese}
        />
      )}

      {onBack && (
        <Button variant="ghost" onClick={onBack} className="mb-6 text-muted-foreground hover:text-primary">
          <ArrowLeft className="w-4 h-4 mr-2" />
          返回文章列表
        </Button>
      )}
      <div className="mb-10 text-center">
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-2">{article.title}</h1>
        <div className="flex justify-center gap-4 mb-4">
          {[1, 2, 3, 4, 5].map((s) => (
            <div key={s} className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-all ${currentStep === s ? "bg-primary text-primary-foreground border-primary" : s < currentStep ? "bg-primary/20 text-primary border-primary/20" : "bg-secondary text-muted-foreground border-white/5"}`}>{s}</div>
          ))}
        </div>
        <p className="text-muted-foreground font-medium">
          Step {currentStep}/{totalSteps} {stepLabels[currentStep - 1]}
        </p>
      </div>

      {/* Step 5: Speaking Practice */}
      {currentStep === 5 ? (
        <SpeakingPractice article={article} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 flex flex-col gap-6">
            <div className="bg-card rounded-xl overflow-hidden aspect-[4/3] relative border border-white/5">
              <img src={article.pages[0]?.image} alt="Illustration" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              <div className="absolute inset-0 bg-gradient-to-t from-background/40 to-transparent" />
            </div>

            {(currentStep === 3 || currentStep === 4) && (
              <div className="bg-secondary rounded-xl p-6 flex flex-col gap-6">
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-mono text-muted-foreground">
                    <span>{formatTime(currentTime)}</span>
                    <span>{formatTime(duration)}</span>
                  </div>
                  <Progress value={progress} className="h-1.5" />
                </div>
                <div className="flex items-center justify-center gap-8">
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary" onClick={() => seek(Math.max(0, currentTime - 10))}><RotateCcw className="w-6 h-6" /></Button>
                  <Button onClick={handleTogglePlay} className="w-16 h-16 rounded-full tonal-gradient flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all border-none">
                    {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
                  </Button>
                  <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-primary" onClick={() => seek(Math.min(duration, currentTime + 10))}><FastForward className="w-6 h-6" /></Button>
                </div>
                <div className="flex justify-between items-center bg-background/50 rounded-full p-1 border border-white/5">
                  {[0.5, 0.75, 1.0, 1.25].map((rate) => (
                    <button key={rate} onClick={() => setPlaybackRate(rate)} className={`flex-1 py-1.5 text-xs font-bold rounded-full transition-all ${playbackRate === rate ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-primary"}`}>{rate}x</button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="bg-card rounded-xl p-8 min-h-[400px] flex flex-col justify-between border border-white/5">
              <div className="space-y-10">
                {article.pages.map((page, i) => (
                  <motion.div key={i} className={`relative group cursor-pointer transition-all ${currentStep === 4 ? "blur-sm hover:blur-none" : ""} ${(currentStep === 3 || currentStep === 4) && i === 0 ? "opacity-100" : "opacity-60 hover:opacity-100"}`}>
                    {(currentStep === 3 || currentStep === 4) && i === 0 && <div className="absolute -left-6 top-1/2 -translate-y-1/2 text-primary"><Play className="w-4 h-4 fill-current" /></div>}
                    <p className={`text-2xl md:text-3xl font-bold leading-relaxed ${(currentStep === 3 || currentStep === 4) && i === 0 ? "text-primary drop-shadow-[0_0_15px_rgba(79,70,229,0.3)]" : "text-foreground"}`}>
                      {currentStep <= 2 ? renderClickableText(page.text, false) : page.text}
                    </p>
                    {showTranslation && <p className="text-sm text-muted-foreground mt-2 italic">{page.translation}</p>}
                  </motion.div>
                ))}
              </div>
              <div className="mt-12 pt-8 border-t border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <Button variant="ghost" size="sm" onClick={toggleTranslation} className="text-xs">{showTranslation ? "隐藏翻译" : "显示翻译"}</Button>
                  {(currentStep === 3 || currentStep === 4) && (
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Headphones className="w-4 h-4" />
                      <span className="text-sm font-medium">听读次数: <span className="text-primary font-bold">{listenCount}</span> 遍</span>
                    </div>
                  )}
                </div>
                <Button onClick={handleNextStep} className="rounded-full px-8 tonal-gradient h-12 font-bold border-none">
                  {currentStep === totalSteps ? "全部完成" : currentStep === 4 ? "进入跟读" : "下一步"}
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
            </div>

            <div className="bg-accent/20 border border-primary/10 rounded-xl p-5 flex gap-4 items-start">
              <div className="p-2 bg-primary/10 rounded-lg text-primary"><Lightbulb className="w-5 h-5" /></div>
              <div>
                <p className="text-sm font-semibold mb-1">学习建议</p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {currentStep === 1 && "提示：点击单词查看意思，理解整句含义。"}
                  {currentStep === 2 && "提示：通读全文，确保对故事情节有完整把握。"}
                  {currentStep === 3 && "提示：反复听读直到每句话的声音和文字完全对应。"}
                  {currentStep === 4 && "提示：闭上眼睛，纯听音频，让英语声音在大脑中自然流淌。"}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
