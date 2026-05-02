import { useState, useEffect, type MouseEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { BookOpen, Headphones, Sparkles, ChevronRight, Search, Trash2 } from "lucide-react";
import { useLearningStore, type Article } from "@/src/store/useLearningStore";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface ArticleListProps {
  onSelectArticle: (articleId: string) => void;
  isLoggedIn?: boolean;
  onRequireLogin?: () => boolean;
}

export function ArticleList({ onSelectArticle, isLoggedIn, onRequireLogin }: ArticleListProps) {
  const { articles, setArticles, addArticleLocal } = useLearningStore();
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showGenerateDialog, setShowGenerateDialog] = useState(false);

  const [genLevel, setGenLevel] = useState("A1");
  const [genTopic, setGenTopic] = useState("");
  const [genWordCount, setGenWordCount] = useState(200);
  const [generating, setGenerating] = useState(false);

  const topics = ["动物", "冒险", "日常", "旅行", "校园", "美食", "自然", "友情"];

  useEffect(() => {
    api.getArticles().then(setArticles).catch(console.error);
  }, []);

  const filteredArticles = articles.filter((a) => {
    const matchesLevel = levelFilter === "all" || a.level === levelFilter;
    const matchesSearch = !searchQuery ||
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (a.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesLevel && matchesSearch;
  });

  const getStepLabel = (step: number) => {
    switch (step) {
      case 1: return "理解阅读";
      case 2: return "通读全文";
      case 3: return "边听边读";
      case 4: return "纯听内化";
      case 5: return "口语跟读";
      default: return "未开始";
    }
  };

  const handleDelete = async (articleId: string, e: MouseEvent) => {
    e.stopPropagation();
    if (!confirm("确定要删除这篇文章吗？")) return;
    try {
      await api.deleteArticle(articleId);
      const updated = await api.getArticles();
      setArticles(updated);
    } catch (err) {
      console.error('Delete failed:', err);
      alert('删除文章失败');
    }
  };

  const handleGenerate = async () => {
    if (onRequireLogin && !onRequireLogin()) return;
    setGenerating(true);
    try {
      const newArticle = await api.generateArticle({
        level: genLevel,
        topic: genTopic,
        wordCount: genWordCount,
      });
      addArticleLocal(newArticle);
      setShowGenerateDialog(false);
      setGenTopic('');
    } catch (err) {
      console.error('Generation failed:', err);
      alert('文章生成失败，请检查 AI 配置是否正确。');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-8 py-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">阅读材料</h1>
          <p className="text-muted-foreground font-medium">共 {articles.length} 篇文章</p>
        </div>

        <Dialog open={showGenerateDialog} onOpenChange={setShowGenerateDialog}>
          <DialogTrigger asChild>
            <Button className="rounded-full tonal-gradient border-none h-10">
              <Sparkles className="w-4 h-4 mr-2" />
              AI 生成新文章
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-white/5 max-w-lg relative overflow-hidden">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                AI 生成新文章
              </DialogTitle>
            </DialogHeader>
            {generating && (
              <div className="absolute inset-0 z-50 bg-background/80 backdrop-blur-sm rounded-xl flex flex-col items-center justify-center gap-4">
                <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}>
                  <Sparkles className="w-10 h-10 text-primary" />
                </motion.div>
                <p className="text-sm font-medium text-muted-foreground">AI 正在创作中，请稍候...</p>
              </div>
            )}
            <div className="space-y-6 pt-4 relative">
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">级别</label>
                <div className="flex gap-2">
                  {["A1", "A2", "B1", "B2"].map((l) => (
                    <button key={l} onClick={() => setGenLevel(l)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${genLevel === l ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>{l}</button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">主题</label>
                <div className="flex flex-wrap gap-2">
                  {topics.map((t) => (
                    <button key={t} onClick={() => setGenTopic(t)} className={`px-3 py-1.5 rounded-full text-sm transition-all ${genTopic === t ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground border border-white/5"}`}>{t}</button>
                  ))}
                  <input value={genTopic} onChange={(e) => setGenTopic(e.target.value)} placeholder="或自定义..." className="px-3 py-1.5 rounded-full text-sm bg-secondary border border-white/5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 w-28" />
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">词数</label>
                <div className="flex gap-2">
                  {[200, 400, 600].map((count) => (
                    <button key={count} onClick={() => setGenWordCount(count)} className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${genWordCount === count ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>{count} 词</button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-muted-foreground bg-secondary/50 rounded-lg p-3">生成将消耗 AI API 额度，相同参数会使用缓存。</p>
              <Button onClick={handleGenerate} className="w-full h-12 rounded-xl tonal-gradient font-bold border-none" disabled={generating}>
                {generating ? (
                  <span className="flex items-center gap-2">
                    <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: "linear" }}><Sparkles className="w-4 h-4" /></motion.div>
                    生成中...
                  </span>
                ) : "生成文章"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </header>

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="搜索文章标题或描述..." className="pl-10 bg-card border-white/10" />
        </div>
        <div className="flex gap-2">
          {["all", "A1", "A2", "B1", "B2"].map((l) => (
            <button key={l} onClick={() => setLevelFilter(l)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${levelFilter === l ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground border border-white/5"}`}>{l === "all" ? "全部" : l}</button>
          ))}
        </div>
      </div>

      {filteredArticles.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
          <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
            <BookOpen className="w-10 h-10 text-primary" />
          </div>
          <h2 className="text-2xl font-bold">还没有文章</h2>
          <p className="text-muted-foreground max-w-md">点击上方"AI 生成新文章"按钮，让 AI 为你创作一篇分级英文故事。</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filteredArticles.map((article, i) => (
              <motion.div
                key={article.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: i * 0.05 }}
                className="group bg-card rounded-xl border border-white/5 overflow-hidden hover:border-primary/20 transition-all cursor-pointer"
                onClick={() => onSelectArticle(article.id)}
              >
                <div className="aspect-video relative overflow-hidden">
                  <img src={article.pages[0]?.image || "https://picsum.photos/seed/default/800/600"} alt={article.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" referrerPolicy="no-referrer" />
                  <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
                  <div className="absolute bottom-3 left-3 flex gap-2">
                    <Badge className="text-[10px] bg-primary/90 text-primary-foreground">{article.level}</Badge>
                    {article.audioUrl && <Badge variant="secondary" className="text-[10px]"><Headphones className="w-3 h-3 mr-1" />音频</Badge>}
                  </div>
                  <button
                    onClick={(e) => handleDelete(article.id, e)}
                    className="absolute top-3 right-3 p-2 rounded-lg bg-background/80 text-muted-foreground hover:text-red-500 hover:bg-background opacity-0 group-hover:opacity-100 transition-all"
                    title="删除文章"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5 space-y-3">
                  <h3 className="font-bold text-lg leading-tight group-hover:text-primary transition-colors">{article.title}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2">{article.description}</p>
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-muted-foreground">进度: Step {article.currentStep}/5</span>
                      <span className="text-primary font-medium">{getStepLabel(article.currentStep)}</span>
                    </div>
                    <Progress value={(article.currentStep / 5) * 100} className="h-1" />
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-muted-foreground">{article.wordCount} 词 · {article.pages.length} 页</span>
                    <Button size="sm" variant="ghost" className="text-primary hover:text-primary h-8">
                      {article.completed ? "重新学习" : "继续学习"}
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
