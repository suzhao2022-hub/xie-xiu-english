import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle2 } from "lucide-react";
import { useLearningStore, type Word } from "@/src/store/useLearningStore";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface WordReviewProps {
  onRequireLogin?: () => boolean;
}

export function WordReview({ onRequireLogin }: WordReviewProps) {
  const { words, setWords } = useLearningStore();
  const reviewWords = words.filter(w => w.blackDots > 0 || w.status === 'learning');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);

  useEffect(() => {
    api.getWords().then(setWords).catch(console.error);
  }, []);

  const currentWord = reviewWords[currentIndex];
  const progress = reviewWords.length > 0 ? ((currentIndex + 1) / reviewWords.length) * 100 : 100;

  const handleReview = async (remembered: boolean) => {
    if (!currentWord) return;
    if (onRequireLogin && !onRequireLogin()) return;
    try {
      await api.reviewWord(currentWord.id, remembered ? 'remembered' : 'forgot');
      const updated = await api.getWords();
      setWords(updated);
    } catch (err) {
      console.error(err);
    }

    if (currentIndex < reviewWords.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setShowMeaning(false);
    }
  };

  if (reviewWords.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center space-y-6">
        <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-500" />
        </div>
        <h2 className="text-2xl font-bold">暂无待复习单词</h2>
        <p className="text-muted-foreground">太棒了！你已经完成了所有的复习任务。</p>
      </div>
    );
  }

  return (
    <div className="flex-grow flex flex-col items-center justify-center px-6 py-12 max-w-4xl mx-auto w-full min-h-[70vh]">
      <header className="w-full mb-12">
        <h1 className="text-3xl font-bold tracking-tight mb-2">复习单词</h1>
        <p className="text-muted-foreground font-medium">
          今日待复习: {reviewWords.length}个 <span className="mx-2 opacity-30">|</span> 已完成: {currentIndex}个
        </p>
      </header>

      <section className="w-full relative">
        <motion.div
          layoutId="review-card"
          className="bg-card min-h-[350px] w-full rounded-3xl flex flex-col items-center justify-center p-12 border border-white/5 shadow-2xl"
        >
          <div className="text-center">
            <div className="flex justify-center gap-1 mb-4">
              {Array.from({ length: currentWord.blackDots }).map((_, i) => (
                <div key={i} className="w-2 h-2 bg-orange-500 rounded-full" />
              ))}
            </div>
            <h2 className="text-6xl font-black text-primary tracking-tighter mb-8">
              {currentWord.english}
            </h2>

            <AnimatePresence mode="wait">
              {!showMeaning ? (
                <Button variant="ghost" onClick={() => setShowMeaning(true)} className="text-muted-foreground">
                  [想不起来了？点击查看]
                </Button>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-2xl font-bold text-foreground"
                >
                  {currentWord.chinese}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </section>

      <div className="w-full grid grid-cols-2 gap-6 mt-12 max-w-xl">
        <Button variant="outline" size="lg" onClick={() => handleReview(false)} className="h-16 rounded-xl border-white/10 hover:bg-destructive/10 hover:text-destructive">[想不起来]</Button>
        <Button size="lg" onClick={() => handleReview(true)} className="h-16 rounded-xl tonal-gradient font-bold border-none">[想起来了]</Button>
      </div>

      <div className="w-full mt-12">
        <div className="flex justify-between text-[10px] font-bold tracking-widest text-muted-foreground uppercase mb-2">
          <span>Review Progress</span>
          <span>{currentIndex + 1}/{reviewWords.length}</span>
        </div>
        <Progress value={progress} className="h-1" />
      </div>
    </div>
  );
}
