import { useState, useEffect } from "react";
import { Navbar } from "./components/layout/Navbar";
import { Dashboard } from "./components/dashboard/Dashboard";
import { WordLearning } from "./components/words/WordLearning";
import { WordBook } from "./components/words/WordBook";
import { ArticleList } from "./components/reading/ArticleList";
import { ArticleReader } from "./components/reading/ArticleReader";
import { ListeningView } from "./components/listening/ListeningView";
import { StatsView } from "./components/stats/StatsView";
import { SettingsView } from "./components/settings/SettingsView";
import { UserLogin } from "./components/auth/UserLogin";
import { api } from "@/src/lib/api";
import { TooltipProvider } from "@/components/ui/tooltip";

export default function App() {
  const [currentTab, setCurrentTab] = useState("home");
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [showLogin, setShowLogin] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [username, setUsername] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);

  // Check login status on mount
  useEffect(() => {
    const token = localStorage.getItem("user_token");
    if (token) {
      api.getMe().then((res) => {
        setIsLoggedIn(true);
        setUsername(res.username);
        setIsAdmin(!!res.isAdmin);
      }).catch(() => {
        localStorage.removeItem("user_token");
      });
    }
  }, []);

  const handleLogin = (token: string, name: string) => {
    setIsLoggedIn(true);
    setUsername(name);
    setShowLogin(false);
  };

  const handleLogout = async () => {
    try { await api.logout(); } catch {}
    localStorage.removeItem("user_token");
    setIsLoggedIn(false);
    setUsername("");
  };

  const handleSelectArticle = (articleId: string) => {
    setSelectedArticleId(articleId);
    setCurrentTab("reading-detail");
  };

  const handleBackToList = () => {
    setSelectedArticleId(null);
    setCurrentTab("reading");
  };

  const requireLogin = () => {
    if (!isLoggedIn) {
      setShowLogin(true);
      return false;
    }
    return true;
  };

  const renderContent = () => {
    switch (currentTab) {
      case "home":
        return <Dashboard onNavigate={setCurrentTab} username={username} isLoggedIn={isLoggedIn} onRequireLogin={requireLogin} />;
      case "words":
        return <WordLearning isLoggedIn={isLoggedIn} onRequireLogin={requireLogin} />;
      case "words-book":
        return <WordBook isLoggedIn={isLoggedIn} onRequireLogin={requireLogin} />;
      case "reading":
        return <ArticleList onSelectArticle={handleSelectArticle} isLoggedIn={isLoggedIn} onRequireLogin={requireLogin} />;
      case "reading-detail":
        return selectedArticleId ? (
          <ArticleReader articleId={selectedArticleId} onBack={handleBackToList} isLoggedIn={isLoggedIn} onRequireLogin={requireLogin} />
        ) : (
          <ArticleList onSelectArticle={handleSelectArticle} isLoggedIn={isLoggedIn} onRequireLogin={requireLogin} />
        );
      case "listening":
        return <ListeningView />;
      case "stats":
        return <StatsView />;
      case "settings":
        return <SettingsView isLoggedIn={isLoggedIn} isAdmin={isAdmin} onRequireLogin={requireLogin} />;
      default:
        return <Dashboard onNavigate={setCurrentTab} isLoggedIn={isLoggedIn} onRequireLogin={requireLogin} />;
    }
  };

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-background text-foreground selection:bg-primary/30 selection:text-primary-foreground">
        <Navbar
          currentTab={currentTab}
          onTabChange={setCurrentTab}
          isLoggedIn={isLoggedIn}
          username={username}
          onLogin={() => setShowLogin(true)}
          onLogout={handleLogout}
        />
        <main className="pb-20">
          {renderContent()}
        </main>

        <footer className="bg-background w-full py-12 border-t border-white/5 mt-20">
          <div className="flex flex-col items-center gap-4 w-full">
            <span className="text-xs uppercase tracking-widest text-muted-foreground">
              © 2024 Xie Xiu English. The Nocturnal Archive.
            </span>
            <div className="flex gap-8">
              <a href="#" className="text-muted-foreground hover:text-primary text-xs uppercase tracking-widest transition-colors">Privacy</a>
              <a href="#" className="text-muted-foreground hover:text-primary text-xs uppercase tracking-widest transition-colors">Terms</a>
              <a href="#" className="text-muted-foreground hover:text-primary text-xs uppercase tracking-widest transition-colors">Contact</a>
            </div>
          </div>
        </footer>

        {showLogin && (
          <UserLogin onLogin={handleLogin} onClose={() => setShowLogin(false)} />
        )}
      </div>
    </TooltipProvider>
  );
}
