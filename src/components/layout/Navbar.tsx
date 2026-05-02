import { Settings, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";

interface NavbarProps {
  currentTab: string;
  onTabChange: (tab: string) => void;
  isLoggedIn?: boolean;
  username?: string;
  onLogin?: () => void;
  onLogout?: () => void;
}

export function Navbar({ currentTab, onTabChange, isLoggedIn, username, onLogin, onLogout }: NavbarProps) {
  const tabs = [
    { id: "home", label: "首页" },
    { id: "words", label: "单词" },
    { id: "reading", label: "阅读" },
    { id: "listening", label: "听力" },
    { id: "stats", label: "统计" },
  ];

  const getActiveTab = () => {
    if (currentTab === "words-book" || currentTab === "words") return "words";
    if (currentTab === "reading" || currentTab === "reading-detail") return "reading";
    return currentTab;
  };
  const activeTab = getActiveTab();

  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-white/5">
      <nav className="flex justify-between items-center px-8 py-4 w-full max-w-7xl mx-auto">
        <div className="flex items-center gap-12">
          <span className="text-2xl font-bold bg-gradient-to-br from-[#4f46e5] to-[#c3c0ff] bg-clip-text text-transparent tracking-tight font-heading">
            邪修英语
          </span>
          <div className="hidden md:flex gap-8">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`text-sm font-medium transition-all relative pb-1 ${
                  activeTab === tab.id
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary-container rounded-full" />
                )}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground hover:text-primary"
            onClick={() => onTabChange("settings")}
          >
            <Settings className="w-5 h-5" />
          </Button>
          {isLoggedIn ? (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="w-4 h-4 text-primary" />
              </div>
              <span className="text-sm font-medium">{username}</span>
              <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-destructive h-8 w-8" onClick={onLogout}>
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <Button variant="outline" size="sm" onClick={onLogin}>
              <User className="w-4 h-4 mr-1" />
              登录
            </Button>
          )}
        </div>
      </nav>
    </header>
  );
}
