import { useState } from "react";
import { AdminDashboard } from "./AdminDashboard";
import { WordManager } from "./WordManager";
import { ArticleManager } from "./ArticleManager";
import { UserManager } from "./UserManager";
import { LogViewer } from "./LogViewer";
import { AnnouncementManager } from "./AnnouncementManager";
import { ChangePassword } from "./ChangePassword";
import { Button } from "@/components/ui/button";

type Section = "dashboard" | "words" | "articles" | "users" | "logs" | "announcements" | "password";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "dashboard", label: "仪表盘" },
  { id: "words", label: "单词管理" },
  { id: "articles", label: "文章管理" },
  { id: "users", label: "用户管理" },
  { id: "logs", label: "系统日志" },
  { id: "announcements", label: "公告管理" },
  { id: "password", label: "修改密码" },
];

export function AdminLayout({ onLogout }: { onLogout: () => void }) {
  const [section, setSection] = useState<Section>("dashboard");

  const renderSection = () => {
    switch (section) {
      case "dashboard": return <AdminDashboard />;
      case "words": return <WordManager />;
      case "articles": return <ArticleManager />;
      case "users": return <UserManager />;
      case "logs": return <LogViewer />;
      case "announcements": return <AnnouncementManager />;
      case "password": return <ChangePassword />;
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-50 border-b border-white/5 bg-card/80 backdrop-blur">
        <div className="max-w-7xl mx-auto px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <h1 className="text-xl font-bold bg-gradient-to-br from-[#4f46e5] to-[#c3c0ff] bg-clip-text text-transparent">
              邪修英语 · 管理后台
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <a href="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">← 返回前台</a>
            <Button variant="outline" size="sm" onClick={onLogout}>退出登录</Button>
          </div>
        </div>
      </header>
      <div className="max-w-7xl mx-auto px-8 py-6">
        <div className="flex gap-2 flex-wrap mb-8">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSection(s.id)}
              className={`text-sm px-4 py-2 rounded-lg transition-colors ${
                section === s.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-accent text-muted-foreground hover:text-foreground"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <div>{renderSection()}</div>
      </div>
    </div>
  );
}
