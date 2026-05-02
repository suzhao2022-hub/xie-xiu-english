import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { CheckCircle2, Play, ArrowRight, Flame, CalendarCheck, Headphones } from "lucide-react";
import { useLearningStore } from "@/src/store/useLearningStore";
import { api } from "@/src/lib/api";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { AnnouncementBanner } from "@/src/components/AnnouncementBanner";

interface DashboardProps {
  onNavigate?: (tab: string) => void;
  username?: string;
  isLoggedIn?: boolean;
  onRequireLogin?: () => boolean;
}

export function Dashboard({ onNavigate, username, isLoggedIn, onRequireLogin }: DashboardProps) {
  const { streak, totalWordsLearned, totalArticlesRead, totalListeningHours, words, setStats, setWords } = useLearningStore();
  const [checkedInToday, setCheckedInToday] = useState(false);
  const [checkinStreak, setCheckinStreak] = useState(0);
  const [weekHistory, setWeekHistory] = useState<{ date: string; checkedIn: boolean }[]>([]);
  const [checkingIn, setCheckingIn] = useState(false);

  useEffect(() => {
    api.getStats().then((s) => {
      setStats({
        streak: s.streak ?? 0,
        totalWordsLearned: s.total_words_learned ?? 0,
        totalArticlesRead: s.total_articles_read ?? 0,
        totalListeningHours: s.total_listening_minutes ? s.total_listening_minutes / 60 : 0,
      });
    }).catch(console.error);

    api.getWords().then(setWords).catch(console.error);

    api.getCheckinStatus().then((status) => {
      setCheckedInToday(status.checkedInToday);
      setCheckinStreak(status.streak);
      setWeekHistory(status.history || []);
    }).catch(() => {});
  }, []);

  const handleCheckin = async () => {
    if (checkedInToday || checkingIn) return;
    if (onRequireLogin && !onRequireLogin()) return;
    setCheckingIn(true);
    try {
      const res = await api.checkin();
      setCheckedInToday(true);
      setCheckinStreak(res.streak);
      // Refresh status
      const status = await api.getCheckinStatus();
      setWeekHistory(status.history || []);
    } catch (err) {
      console.error(err);
    } finally {
      setCheckingIn(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const todayReviewCount = words.filter(w => w.status === 'learning' || (w.blackDots > 0 && (!w.nextReview || w.nextReview.slice(0, 10) <= today))).length;
  const todayNewCount = words.filter(w => w.status === 'new').length;
  const todayDoneCount = words.filter(w => w.status === 'learned' || (w.lastReviewed && w.lastReviewed.slice(0, 10) === today)).length;

  const stats = [
    { label: "今日待复习", value: todayReviewCount, unit: "个", color: "text-primary" },
    { label: "今日新学", value: todayNewCount, unit: "个", color: "text-foreground" },
    { label: "连续学习", value: streak, unit: "天", color: "text-primary" },
  ];

  const weekDayNames = ['日', '一', '二', '三', '四', '五', '六'];

  return (
    <div className="space-y-12 max-w-7xl mx-auto px-8 py-10">
      <section className="space-y-2">
        <h1 className="text-4xl font-extrabold tracking-tight">欢迎回来{username ? `，${username}` : ''}！今天是学习的第 {streak} 天</h1>
        <p className="text-muted-foreground text-sm tracking-widest uppercase">
          THE NOCTURNAL ARCHIVE · LEVEL 4 PRACTITIONER
        </p>
      </section>

      <AnnouncementBanner />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-8 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {stats.map((stat, i) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="bg-card p-6 rounded-xl flex flex-col justify-between h-40 hover:bg-accent/50 transition-colors group cursor-default"
              >
                <span className="text-muted-foreground text-xs font-medium uppercase tracking-widest">{stat.label}</span>
                <div className="flex items-baseline gap-2">
                  <span className={`text-4xl font-black tracking-tighter ${stat.color}`}>{stat.value}</span>
                  <span className="text-muted-foreground text-sm">{stat.unit}</span>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="bg-card p-8 rounded-xl space-y-6">
            <div className="flex justify-between items-end">
              <div>
                <h3 className="text-lg font-bold">今日学习进度</h3>
                <p className="text-muted-foreground text-xs uppercase tracking-widest mt-1">坚持就是胜利</p>
              </div>
              <span className="text-4xl font-black text-primary tracking-tighter">{totalWordsLearned}</span>
            </div>
            <Progress value={Math.min(100, (todayReviewCount > 0 ? (todayDoneCount / (todayReviewCount + todayNewCount)) * 100 : 0))} className="h-1" />
            <p className="text-xs text-muted-foreground">已学单词总数: {totalWordsLearned} · 文章: {totalArticlesRead}</p>
          </div>
        </div>

        <div className="md:col-span-4 space-y-6">
          {/* Check-in card */}
          <div className="bg-card p-6 rounded-xl space-y-4 border border-white/5">
            <div className="flex items-center justify-between">
              <h3 className="font-bold flex items-center gap-2">
                <Flame className="w-5 h-5 text-orange-500" />
                今日修炼
              </h3>
              {checkedInToday && (
                <span className="text-xs text-green-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 已打卡
                </span>
              )}
            </div>
            <Button
              onClick={handleCheckin}
              disabled={checkedInToday || checkingIn}
              className={`w-full h-12 rounded-xl font-bold border-none transition-all ${
                checkedInToday
                  ? "bg-green-500/20 text-green-400 cursor-default"
                  : "tonal-gradient hover:scale-[1.02] active:scale-[0.98]"
              }`}
            >
              {checkedInToday ? `已连续打卡 ${checkinStreak} 天` : checkingIn ? "打卡中..." : "签到修炼"}
            </Button>
            {/* 7-day mini calendar */}
            <div className="flex justify-between gap-1">
              {weekHistory.map((day) => {
                const d = new Date(day.date);
                const dayName = weekDayNames[d.getDay()];
                return (
                  <div key={day.date} className="flex flex-col items-center gap-1">
                    <span className="text-[10px] text-muted-foreground">{dayName}</span>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold ${
                      day.checkedIn ? "bg-green-500/20 text-green-400" : "bg-secondary text-muted-foreground"
                    }`}>
                      {day.checkedIn ? <CheckCircle2 className="w-3.5 h-3.5" /> : d.getDate()}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-card p-6 rounded-xl space-y-4">
            <h3 className="font-bold">快速开始</h3>
            <div className="space-y-3">
              <button onClick={() => { if (onRequireLogin && !onRequireLogin()) return; onNavigate?.("words"); }} className="w-full text-left p-3 rounded-lg hover:bg-accent/50 transition-colors flex items-center gap-3 group">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary"><Play className="w-4 h-4" /></div>
                <div className="flex-1">
                  <p className="text-sm font-medium">背单词</p>
                  <p className="text-xs text-muted-foreground">{todayReviewCount} 个待复习</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
              <button onClick={() => { if (onRequireLogin && !onRequireLogin()) return; onNavigate?.("reading"); }} className="w-full text-left p-3 rounded-lg hover:bg-accent/50 transition-colors flex items-center gap-3 group">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary"><CheckCircle2 className="w-4 h-4" /></div>
                <div className="flex-1">
                  <p className="text-sm font-medium">读文章</p>
                  <p className="text-xs text-muted-foreground">{totalArticlesRead} 篇已读</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
              <button onClick={() => { if (onRequireLogin && !onRequireLogin()) return; onNavigate?.("listening"); }} className="w-full text-left p-3 rounded-lg hover:bg-accent/50 transition-colors flex items-center gap-3 group">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary"><Headphones className="w-4 h-4" /></div>
                <div className="flex-1">
                  <p className="text-sm font-medium">练听力</p>
                  <p className="text-xs text-muted-foreground">{Math.floor(totalListeningHours)} 小时</p>
                </div>
                <ArrowRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
