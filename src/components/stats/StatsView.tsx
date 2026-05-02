import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { BookOpen, BookText, Clock, Flame, Lightbulb, TrendingUp } from "lucide-react";
import { useLearningStore } from "@/src/store/useLearningStore";
import { api } from "@/src/lib/api";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from "recharts";

interface DailyStat {
  date: string;
  wordsReviewed: number;
  wordsRemembered: number;
  wordsForgot: number;
}

export function StatsView() {
  const { streak, totalWordsLearned, totalArticlesRead, totalListeningHours, words, setStats, setWords } = useLearningStore();
  const [dailyStats, setDailyStats] = useState<DailyStat[]>([]);
  const [levelDist, setLevelDist] = useState<Record<string, number>>({});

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

    api.getStatsDaily().then((data) => {
      setDailyStats(data.daily || []);
      setLevelDist(data.levelDistribution || {});
    }).catch(() => {});
  }, []);

  const learnedWords = words.filter(w => w.status === 'learned').length;

  const overview = [
    { label: "总单词", value: totalWordsLearned, icon: BookOpen, sub: `${learnedWords} 已掌握`, color: "text-primary" },
    { label: "总文章", value: totalArticlesRead, icon: BookText, sub: "已读文章", color: "text-primary" },
    { label: "总时长", value: `${Math.floor(totalListeningHours)}h`, icon: Clock, sub: "听力练习", color: "text-primary" },
    { label: "连续天数", value: streak, icon: Flame, sub: "坚持学习", color: "text-primary", highlight: true },
  ];

  const levels = [
    { label: "A1 - 入门级基础词汇", count: levelDist['A1'] || 0, total: 1500 },
    { label: "A2 - 初级日常应用", count: levelDist['A2'] || 0, total: 1000 },
    { label: "B1 - 中级学术交流", count: levelDist['B1'] || 0, total: 1000 },
    { label: "B2 - 中高级专业词汇", count: levelDist['B2'] || 0, total: 1000 },
  ];

  // Format daily stats for chart
  const chartData = dailyStats.map(d => ({
    ...d,
    dateLabel: d.date.slice(5), // MM-DD
  }));

  // Level distribution for bar chart
  const levelBarData = [
    { level: 'A1', count: levelDist['A1'] || 0 },
    { level: 'A2', count: levelDist['A2'] || 0 },
    { level: 'B1', count: levelDist['B1'] || 0 },
    { level: 'B2', count: levelDist['B2'] || 0 },
  ];

  return (
    <div className="max-w-7xl mx-auto px-8 py-12 space-y-12">
      <header className="space-y-2">
        <h1 className="text-4xl font-extrabold tracking-tight">学识档案</h1>
        <p className="text-muted-foreground max-w-2xl">The Scholar's Archive. 追踪你的修行进度与知识积累。</p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {overview.map((item, i) => (
          <motion.div
            key={item.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className={`bg-card p-6 rounded-xl flex flex-col justify-between group hover:bg-accent/30 transition-colors border ${item.highlight ? "border-primary/20" : "border-white/5"}`}
          >
            <div className="flex justify-between items-start">
              <span className="text-muted-foreground text-sm font-medium uppercase tracking-widest">{item.label}</span>
              <item.icon className={`w-5 h-5 ${item.color}`} />
            </div>
            <div className="mt-8">
              <div className="text-4xl font-black tracking-tighter">{item.value}</div>
              <div className={`text-xs mt-1 font-semibold ${item.highlight ? "text-primary" : "text-muted-foreground"}`}>{item.sub}</div>
            </div>
          </motion.div>
        ))}
      </section>

      {/* Charts Section */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Review Chart */}
        <div className="bg-card p-8 rounded-xl border border-white/5 space-y-4">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              每日复习趋势
            </h3>
            <p className="text-xs text-muted-foreground uppercase tracking-widest">过去30天</p>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
                <YAxis tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
                <Tooltip
                  contentStyle={{
                    background: '#1a1f36',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line type="monotone" dataKey="wordsRemembered" name="记住" stroke="#4ade80" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="wordsForgot" name="忘记" stroke="#f97316" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="wordsReviewed" name="总复习" stroke="#818cf8" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[280px] text-muted-foreground text-sm">
              暂无复习数据，开始学习后将显示趋势图
            </div>
          )}
        </div>

        {/* Level Distribution Chart */}
        <div className="bg-card p-8 rounded-xl border border-white/5 space-y-4">
          <div>
            <h3 className="text-lg font-bold">等级分布</h3>
            <p className="text-xs text-muted-foreground uppercase tracking-widest">各级别单词数量</p>
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={levelBarData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="level" tick={{ fontSize: 12, fill: 'rgba(255,255,255,0.6)' }} />
              <YAxis tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.4)' }} />
              <Tooltip
                contentStyle={{
                  background: '#1a1f36',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '8px',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" name="单词数" fill="#818cf8" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Level Progress */}
      <section className="bg-card p-8 rounded-xl space-y-8 border border-white/5">
        <div>
          <h3 className="text-lg font-bold">掌握等级</h3>
          <p className="text-xs text-muted-foreground uppercase tracking-widest">基于词汇库的学习进度</p>
        </div>
        <div className="space-y-8">
          {levels.map((level) => {
            const pct = level.total > 0 ? Math.round((level.count / level.total) * 100) : 0;
            return (
              <div key={level.label} className="space-y-2">
                <div className="flex justify-between text-sm font-medium">
                  <span>{level.label}</span>
                  <span className="text-primary">{pct}%</span>
                </div>
                <Progress value={pct} className="h-2" />
                <div className="text-[10px] text-muted-foreground">{level.count} / {level.total} 单词</div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="relative bg-card p-12 rounded-xl overflow-hidden group border border-white/5">
        <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-12">
          <div className="w-32 h-32 rounded-2xl bg-secondary flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
            <Lightbulb className="w-16 h-16 text-primary/40" />
          </div>
          <div className="flex-1 space-y-4 text-center md:text-left">
            <h4 className="text-sm font-bold text-primary uppercase tracking-[0.2em]">修行的洞见</h4>
            <p className="text-2xl font-medium leading-relaxed italic">"语言并非知识的集合，而是思维的延伸。你现在的每一分钟统计，都是在重塑未来的灵魂结构。"</p>
            <p className="text-muted-foreground text-sm">— 《邪修录》卷二 · 冥想篇</p>
          </div>
        </div>
      </section>
    </div>
  );
}
