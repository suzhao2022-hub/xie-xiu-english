import { useState, useEffect } from "react";
import { api } from "@/src/lib/api";
import { motion } from "motion/react";

interface DashboardData {
  overview: {
    totalWords: number; learnedWords: number; totalArticles: number;
    completedArticles: number; logCount: number; userCount: number; activeAnnouncements: number;
  };
  stats: Record<string, number>;
  recentLogs: Array<{ id: number; type: string; message: string; created_at: string }>;
}

export function AdminDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    api.getAdminDashboard().then(setData).catch(console.error);
  }, []);

  if (!data) return <div className="text-muted-foreground p-8">加载中...</div>;

  const cards = [
    { label: "总单词数", value: data.overview.totalWords, color: "text-blue-400" },
    { label: "已学单词", value: data.overview.learnedWords, color: "text-green-400" },
    { label: "总文章数", value: data.overview.totalArticles, color: "text-purple-400" },
    { label: "已完成文章", value: data.overview.completedArticles, color: "text-yellow-400" },
    { label: "日志条数", value: data.overview.logCount, color: "text-orange-400" },
    { label: "用户数", value: data.overview.userCount, color: "text-cyan-400" },
    { label: "活跃公告", value: data.overview.activeAnnouncements, color: "text-pink-400" },
    { label: "连续学习", value: data.stats.streak ?? 0, color: "text-primary" },
  ];

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-bold">仪表盘</h2>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {cards.map((card, i) => (
          <motion.div key={card.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="bg-card p-5 rounded-xl border border-white/5">
            <p className="text-muted-foreground text-xs uppercase tracking-widest">{card.label}</p>
            <p className={`text-3xl font-black mt-2 ${card.color}`}>{card.value}</p>
          </motion.div>
        ))}
      </div>
      <div className="bg-card rounded-xl border border-white/5 p-6">
        <h3 className="text-lg font-semibold mb-4">最近日志</h3>
        <div className="space-y-2">
          {data.recentLogs.map((log) => (
            <div key={log.id} className="flex items-center gap-3 text-sm">
              <span className="text-xs px-2 py-0.5 rounded bg-accent text-muted-foreground">{log.type}</span>
              <span className="flex-1 truncate">{log.message}</span>
              <span className="text-muted-foreground text-xs">{log.created_at}</span>
            </div>
          ))}
          {data.recentLogs.length === 0 && <p className="text-muted-foreground text-sm">暂无日志</p>}
        </div>
      </div>
    </div>
  );
}
