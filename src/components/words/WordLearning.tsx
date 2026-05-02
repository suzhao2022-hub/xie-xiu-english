import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, ArrowRight } from "lucide-react";
import { useLearningStore, type Word } from "@/src/store/useLearningStore";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WordReview } from "./WordReview";
import { WordBook } from "./WordBook";

interface WordLearningProps {
  isLoggedIn?: boolean;
  onRequireLogin?: () => boolean;
}

export function WordLearning({ isLoggedIn, onRequireLogin }: WordLearningProps) {
  const { words, setWords } = useLearningStore();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [rememberedCount, setRememberedCount] = useState(0);
  const [forgotCount, setForgotCount] = useState(0);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    api.getWords().then(setWords).catch(console.error);
  }, []);

  const currentWord = words[currentIndex];
  const progress = words.length > 0 ? ((currentIndex + 1) / words.length) * 100 : 0;

  const handleNext = async (remembered: boolean) => {
    if (!currentWord) return;
    if (onRequireLogin && !onRequireLogin()) return;

    if (!remembered && !showHint) {
      // First click on "不认识": call reviewWord and show hint
      try {
        await api.reviewWord(currentWord.id, 'forgot');
        const updated = await api.getWords();
        setWords(updated);
      } catch (err) {
        console.error(err);
      }
      setForgotCount(prev => prev + 1);
      setShowHint(true);
      setShowMeaning(true);
      return;
    }

    if (remembered) {
      try {
        await api.reviewWord(currentWord.id, 'remembered');
        const updated = await api.getWords();
        setWords(updated);
      } catch (err) {
        console.error(err);
      }
      setRememberedCount(prev => prev + 1);
    }

    if (currentIndex >= words.length - 1) {
      setSessionComplete(true);
      return;
    }

    setCurrentIndex(currentIndex + 1);
    setShowMeaning(false);
    setShowHint(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-8 py-10">
      <Tabs defaultValue="learn" className="w-full">
        <div className="flex justify-between items-center mb-8">
          <TabsList className="bg-secondary/50 p-1">
            <TabsTrigger value="learn" className="data-[state=active]:bg-background">背单词</TabsTrigger>
            <TabsTrigger value="review" className="data-[state=active]:bg-background">复习单词</TabsTrigger>
            <TabsTrigger value="book" className="data-[state=active]:bg-background">单词本</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="learn">
          {sessionComplete ? (
            <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-8">
              <h2 className="text-3xl font-bold">学习完成！</h2>
              <div className="bg-card rounded-2xl border border-white/5 p-8 space-y-4 text-center min-w-[300px]">
                <p className="text-muted-foreground">本次学习单词数: {words.length}</p>
                <div className="flex justify-center gap-8">
                  <div>
                    <p className="text-3xl font-bold text-emerald-500">{rememberedCount}</p>
                    <p className="text-sm text-muted-foreground">记住了</p>
                  </div>
                  <div>
                    <p className="text-3xl font-bold text-orange-500">{forgotCount}</p>
                    <p className="text-sm text-muted-foreground">忘记了</p>
                  </div>
                </div>
              </div>
              <Button size="lg" onClick={() => { setSessionComplete(false); setCurrentIndex(0); setRememberedCount(0); setForgotCount(0); setShowHint(false); setShowMeaning(false); }} className="h-12 rounded-xl tonal-gradient font-bold border-none">
                重新学习
              </Button>
            </div>
          ) : !currentWord ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
              <h2 className="text-2xl font-bold">暂无单词</h2>
              <p className="text-muted-foreground">前往"单词本"添加单词开始学习吧</p>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center min-h-[60vh]">
              <header className="w-full mb-12 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight mb-2">
                    背单词 <span className="text-primary/50 ml-2">· {currentWord?.level}</span>
                  </h1>
                  <p className="text-muted-foreground font-medium">
                    今日计划: {words.length}个 <span className="mx-2 opacity-30">|</span> 已完成: {currentIndex}个
                  </p>
                </div>
              </header>

              <section className="w-full relative group max-w-4xl">
                {currentWord?.blackDots > 0 && (
                  <div className="absolute -top-3 -right-3 z-10">
                    <div className="flex gap-1">
                      {Array.from({ length: currentWord.blackDots }).map((_, i) => (
                        <div key={i} className="w-3 h-3 bg-orange-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(249,115,22,0.5)]" />
                      ))}
                    </div>
                  </div>
                )}

                <motion.div
                  layoutId="word-card"
                  onClick={() => setShowMeaning(true)}
                  className="bg-card min-h-[400px] w-full rounded-[100px] flex flex-col items-center justify-center p-12 transition-all duration-300 hover:bg-accent/30 cursor-pointer border border-white/5"
                >
                  <div className="text-center">
                    <span className="text-xs text-primary font-medium tracking-widest uppercase mb-4 block">
                      Current Word
                    </span>
                    <h2 className="text-7xl font-black text-primary tracking-tighter text-glow mb-8">
                      {currentWord?.english}
                    </h2>

                    <AnimatePresence mode="wait">
                      {!showMeaning ? (
                        <motion.button
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          className="mt-4 px-6 py-3 rounded-xl bg-accent/30 text-muted-foreground hover:bg-accent/50 hover:text-foreground transition-all border border-white/5"
                        >
                          [点击显示中文意思]
                        </motion.button>
                      ) : (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="text-3xl font-bold text-foreground"
                        >
                          {currentWord?.chinese}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              </section>

              {showHint ? (
                <div className="w-full max-w-2xl mt-12">
                  <Button
                    size="lg"
                    onClick={() => handleNext(true)}
                    className="w-full h-16 rounded-xl tonal-gradient font-bold shadow-lg group border-none"
                  >
                    下一个
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </div>
              ) : (
              <div className="w-full grid grid-cols-2 gap-6 mt-12 max-w-2xl">
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => handleNext(false)}
                  className="h-16 rounded-xl font-semibold group"
                >
                  <X className="w-5 h-5 text-destructive mr-2" />
                  [不认识]
                </Button>
                <Button
                  size="lg"
                  onClick={() => handleNext(true)}
                  className="h-16 rounded-xl tonal-gradient font-bold shadow-lg group border-none"
                >
                  [认识了，下一个]
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Button>
              </div>
              )}

              <div className="w-full mt-12 max-w-2xl">
                <div className="flex justify-between text-xs font-bold tracking-widest text-muted-foreground uppercase mb-2">
                  <span>Learning Session</span>
                  <span>进度: {currentIndex + 1}/{words.length}</span>
                </div>
                <Progress value={progress} className="h-1" />
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="review">
          <WordReview onRequireLogin={onRequireLogin} />
        </TabsContent>

        <TabsContent value="book">
          <WordBook />
        </TabsContent>
      </Tabs>
    </div>
  );
}
