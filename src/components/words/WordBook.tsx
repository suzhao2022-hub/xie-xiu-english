import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Search, Plus, Trash2, Upload, BookCopy, Sparkles, Pencil } from "lucide-react";
import { useLearningStore, type Word } from "@/src/store/useLearningStore";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface RecommendedWord {
  id: string;
  english: string;
  chinese: string;
  level: string;
}

interface WordBookProps {
  isLoggedIn?: boolean;
  onRequireLogin?: () => boolean;
}

export function WordBook({ isLoggedIn, onRequireLogin }: WordBookProps) {
  const { words, setWords } = useLearningStore();
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showBatchDialog, setShowBatchDialog] = useState(false);
  const [activeTab, setActiveTab] = useState<"my" | "recommended">("my");

  const [newWord, setNewWord] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [newLevel, setNewLevel] = useState<"A1" | "A2" | "B1" | "B2">("A1");

  const [batchText, setBatchText] = useState("");
  const [previewWords, setPreviewWords] = useState<{english: string, chinese: string}[]>([]);
  const [showPreview, setShowPreview] = useState(false);

  // Edit word state
  const [editWord, setEditWord] = useState<Word | null>(null);
  const [editEnglish, setEditEnglish] = useState("");
  const [editChinese, setEditChinese] = useState("");
  const [editLevel, setEditLevel] = useState<"A1" | "A2" | "B1" | "B2">("A1");
  const [showEditDialog, setShowEditDialog] = useState(false);

  // Recommended words state
  const [recommendedWords, setRecommendedWords] = useState<RecommendedWord[]>([]);
  const [recLevelFilter, setRecLevelFilter] = useState<string>("all");
  const [recSearch, setRecSearch] = useState("");
  const [selectedRecIds, setSelectedRecIds] = useState<Set<string>>(new Set());
  const [addingRec, setAddingRec] = useState(false);

  useEffect(() => {
    api.getWords().then(setWords).catch(console.error);
  }, []);

  useEffect(() => {
    if (activeTab === "recommended") {
      const level = recLevelFilter === "all" ? undefined : recLevelFilter;
      api.getRecommendedWords(level).then(setRecommendedWords).catch(console.error);
    }
  }, [activeTab, recLevelFilter]);

  const filteredWords = words.filter((w) => {
    const matchesSearch =
      w.english.toLowerCase().includes(search.toLowerCase()) ||
      w.chinese.includes(search);
    const matchesLevel = levelFilter === "all" || w.level === levelFilter;
    return matchesSearch && matchesLevel;
  });

  const filteredRecommended = recommendedWords.filter((w) => {
    const matchesSearch = !recSearch ||
      w.english.toLowerCase().includes(recSearch.toLowerCase()) ||
      w.chinese.includes(recSearch);
    return matchesSearch;
  });

  const refreshWords = () => api.getWords().then(setWords);

  const handleAddWord = async () => {
    if (!newWord.trim() || !newMeaning.trim()) return;
    if (onRequireLogin && !onRequireLogin()) return;
    try {
      await api.addWord({ english: newWord.trim(), chinese: newMeaning.trim(), level: newLevel });
      setNewWord("");
      setNewMeaning("");
      setShowAddDialog(false);
      refreshWords();
    } catch (err) {
      console.error(err);
    }
  };

  const handlePreviewBatch = () => {
    const lines = batchText.trim().split("\n");
    const parsed: {english: string, chinese: string}[] = [];
    for (const line of lines) {
      const trimmed = line.trim();
      const firstSpaceIdx = trimmed.indexOf(' ');
      if (firstSpaceIdx === -1) continue;
      const english = trimmed.slice(0, firstSpaceIdx);
      const chinese = trimmed.slice(firstSpaceIdx + 1).trim();
      if (!english || !chinese) continue;
      parsed.push({ english, chinese });
    }
    setPreviewWords(parsed);
    setShowPreview(true);
  };

  const handleConfirmImport = async () => {
    if (onRequireLogin && !onRequireLogin()) return;
    for (const w of previewWords) {
      try {
        await api.addWord({ english: w.english, chinese: w.chinese, level: newLevel });
      } catch (err) {
        console.error(err);
      }
    }
    setBatchText("");
    setPreviewWords([]);
    setShowPreview(false);
    setShowBatchDialog(false);
    refreshWords();
  };

  const handleDelete = async (id: string) => {
    if (onRequireLogin && !onRequireLogin()) return;
    try {
      await api.deleteWord(id);
      refreshWords();
    } catch (err) {
      console.error(err);
    }
  };

  const handleEditWord = async () => {
    if (!editWord) return;
    if (onRequireLogin && !onRequireLogin()) return;
    try {
      await api.updateWord(editWord.id, { english: editEnglish, chinese: editChinese, level: editLevel });
      setShowEditDialog(false);
      setEditWord(null);
      refreshWords();
    } catch (err) {
      console.error(err);
    }
  };

  const openEditDialog = (word: Word) => {
    setEditWord(word);
    setEditEnglish(word.english);
    setEditChinese(word.chinese);
    setEditLevel(word.level as "A1" | "A2" | "B1" | "B2");
    setShowEditDialog(true);
  };

  const handleAddRecommended = async (wordId: string) => {
    if (onRequireLogin && !onRequireLogin()) return;
    try {
      await api.copyRecommendedWords([wordId]);
      refreshWords();
      setRecommendedWords(prev => prev.filter(w => w.id !== wordId));
    } catch (err) {
      console.error(err);
    }
  };

  const handleBatchAddRecommended = async () => {
    if (selectedRecIds.size === 0) return;
    if (onRequireLogin && !onRequireLogin()) return;
    setAddingRec(true);
    try {
      await api.copyRecommendedWords([...selectedRecIds]);
      refreshWords();
      setRecommendedWords(prev => prev.filter(w => !selectedRecIds.has(w.id)));
      setSelectedRecIds(new Set());
    } catch (err) {
      console.error(err);
    } finally {
      setAddingRec(false);
    }
  };

  const toggleRecSelect = (id: string) => {
    setSelectedRecIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const levels = ["all", "A1", "A2", "B1", "B2"];

  return (
    <div className="max-w-7xl mx-auto px-8 py-10">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">单词本</h1>
          <p className="text-muted-foreground font-medium">
            总计: {words.length} 个单词
          </p>
        </div>
        <div className="flex gap-3">
          {/* Tab switch */}
          <div className="flex bg-secondary rounded-full p-1">
            <button
              onClick={() => setActiveTab("my")}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all ${activeTab === "my" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              我的单词
            </button>
            <button
              onClick={() => setActiveTab("recommended")}
              className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-all flex items-center gap-1.5 ${activeTab === "recommended" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              推荐词库
            </button>
          </div>
          {activeTab === "my" && (
            <>
              <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
                <DialogTrigger asChild>
                  <Button className="rounded-full tonal-gradient border-none h-10">
                    <Plus className="w-4 h-4 mr-2" />
                    添加单词
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-card border-white/5">
                  <DialogHeader>
                    <DialogTitle>添加新单词</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <div>
                      <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">英文单词</label>
                      <Input value={newWord} onChange={(e) => setNewWord(e.target.value)} placeholder="apple" className="bg-background border-white/10" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">中文意思</label>
                      <Input value={newMeaning} onChange={(e) => setNewMeaning(e.target.value)} placeholder="苹果" className="bg-background border-white/10" />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">级别</label>
                      <div className="flex gap-2">
                        {(["A1", "A2", "B1", "B2"] as const).map((l) => (
                          <button key={l} onClick={() => setNewLevel(l)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${newLevel === l ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>{l}</button>
                        ))}
                      </div>
                    </div>
                    <Button onClick={handleAddWord} className="w-full h-12 rounded-xl tonal-gradient font-bold border-none" disabled={!newWord.trim() || !newMeaning.trim()}>添加</Button>
                  </div>
                </DialogContent>
              </Dialog>

              <Dialog open={showBatchDialog} onOpenChange={(open) => { setShowBatchDialog(open); if (!open) { setShowPreview(false); setPreviewWords([]); } }}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="rounded-full h-10 border-white/10">
                    <Upload className="w-4 h-4 mr-2" />
                    批量导入
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-card border-white/5">
                  <DialogHeader>
                    <DialogTitle>批量导入单词</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <p className="text-sm text-muted-foreground">每行一个单词，格式：<code className="bg-secondary px-1 rounded">英文 中文意思</code></p>
                    <textarea value={batchText} onChange={(e) => setBatchText(e.target.value)} placeholder={"apple 苹果\nbanana 香蕉\ncat 猫"} className="w-full h-40 bg-background border border-white/10 rounded-lg p-3 text-sm resize-none focus:outline-none focus:border-primary/50" />
                    <div>
                      <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">级别</label>
                      <div className="flex gap-2">
                        {(["A1", "A2", "B1", "B2"] as const).map((l) => (
                          <button key={l} onClick={() => setNewLevel(l)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${newLevel === l ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>{l}</button>
                        ))}
                      </div>
                    </div>
                    {!showPreview ? (
                      <Button onClick={handlePreviewBatch} className="w-full h-12 rounded-xl tonal-gradient font-bold border-none" disabled={!batchText.trim()}>预览</Button>
                    ) : (
                      <div className="space-y-4">
                        <div className="bg-background border border-white/10 rounded-lg p-4 max-h-48 overflow-y-auto">
                          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground font-bold uppercase tracking-widest mb-2">
                            <div>英文</div>
                            <div>中文</div>
                          </div>
                          {previewWords.length === 0 ? (
                            <p className="text-sm text-muted-foreground">未解析到有效单词，请检查格式</p>
                          ) : (
                            previewWords.map((w, i) => (
                              <div key={i} className="grid grid-cols-2 gap-2 text-sm py-1 border-t border-white/5">
                                <span className="font-semibold text-primary">{w.english}</span>
                                <span>{w.chinese}</span>
                              </div>
                            ))
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">共 {previewWords.length} 个单词，级别: {newLevel}</p>
                        <div className="flex gap-2">
                          <Button variant="outline" onClick={() => { setShowPreview(false); setPreviewWords([]); }} className="flex-1 h-12 rounded-xl border-white/10">返回修改</Button>
                          <Button onClick={handleConfirmImport} className="flex-1 h-12 rounded-xl tonal-gradient font-bold border-none" disabled={previewWords.length === 0}>确认导入</Button>
                        </div>
                      </div>
                    )}
                  </div>
                </DialogContent>
              </Dialog>
            </>
          )}
        </div>
      </header>

      {activeTab === "my" ? (
        <>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜索单词..." className="pl-10 bg-card border-white/10" />
            </div>
            <div className="flex gap-2">
              {levels.map((l) => (
                <button key={l} onClick={() => setLevelFilter(l)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${levelFilter === l ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground border border-white/5"}`}>{l === "all" ? "全部" : l}</button>
              ))}
            </div>
          </div>

          <div className="bg-card rounded-xl border border-white/5 overflow-hidden">
            <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-secondary/50 text-xs uppercase tracking-widest text-muted-foreground font-bold">
              <div className="col-span-3">单词</div>
              <div className="col-span-4">意思</div>
              <div className="col-span-2">级别</div>
              <div className="col-span-2">黑点</div>
              <div className="col-span-1"></div>
            </div>

            <AnimatePresence>
              {filteredWords.length === 0 ? (
                <div className="px-6 py-12 text-center text-muted-foreground">
                  {search ? "没有找到匹配的单词" : "单词本为空，快去添加单词吧"}
                </div>
              ) : (
                filteredWords.map((word, i) => (
                  <motion.div
                    key={word.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ delay: i * 0.03 }}
                    className="grid grid-cols-12 gap-4 px-6 py-4 items-center border-t border-white/5 hover:bg-accent/30 transition-colors group"
                  >
                    <div className="col-span-3"><span className="text-lg font-bold text-primary">{word.english}</span></div>
                    <div className="col-span-4"><span className="text-sm">{word.chinese}</span></div>
                    <div className="col-span-2"><Badge variant="secondary" className="text-[10px]">{word.level}</Badge></div>
                    <div className="col-span-2 flex gap-1">
                      {word.blackDots > 0 ? Array.from({ length: word.blackDots }).map((_, j) => (
                        <div key={j} className="w-2.5 h-2.5 bg-orange-500 rounded-full" />
                      )) : <span className="text-xs text-muted-foreground">-</span>}
                    </div>
                    <div className="col-span-1 flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground h-8 w-8" onClick={() => openEditDialog(word)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive h-8 w-8" onClick={() => handleDelete(word.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </motion.div>
                ))
              )}
            </AnimatePresence>
          </div>

          <div className="mt-6 flex justify-between text-xs text-muted-foreground">
            <span>共 {filteredWords.length} 个单词</span>
            <div className="flex gap-4">
              <span>A1: {words.filter((w) => w.level === "A1").length}</span>
              <span>A2: {words.filter((w) => w.level === "A2").length}</span>
              <span>B1: {words.filter((w) => w.level === "B1").length}</span>
              <span>B2: {words.filter((w) => w.level === "B2").length}</span>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Recommended words tab */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input value={recSearch} onChange={(e) => setRecSearch(e.target.value)} placeholder="搜索推荐单词..." className="pl-10 bg-card border-white/10" />
            </div>
            <div className="flex gap-2">
              {["all", "A1", "A2"].map((l) => (
                <button key={l} onClick={() => setRecLevelFilter(l)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${recLevelFilter === l ? "bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:text-foreground border border-white/5"}`}>{l === "all" ? "全部" : l}</button>
              ))}
            </div>
            {selectedRecIds.size > 0 && (
              <Button onClick={handleBatchAddRecommended} disabled={addingRec} className="rounded-full tonal-gradient border-none h-10">
                <BookCopy className="w-4 h-4 mr-2" />
                添加选中 ({selectedRecIds.size})
              </Button>
            )}
          </div>

          <div className="bg-card rounded-xl border border-white/5 overflow-hidden">
            <div className="grid grid-cols-12 gap-4 px-6 py-3 bg-secondary/50 text-xs uppercase tracking-widest text-muted-foreground font-bold">
              <div className="col-span-1"></div>
              <div className="col-span-4">单词</div>
              <div className="col-span-4">意思</div>
              <div className="col-span-2">级别</div>
              <div className="col-span-1"></div>
            </div>

            {filteredRecommended.length === 0 ? (
              <div className="px-6 py-12 text-center text-muted-foreground">
                <BookCopy className="w-10 h-10 mx-auto mb-3 opacity-30" />
                {recSearch ? "没有找到匹配的推荐单词" : "所有推荐单词已添加到你的词库"}
              </div>
            ) : (
              filteredRecommended.map((word, i) => (
                <motion.div
                  key={word.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.02 }}
                  className="grid grid-cols-12 gap-4 px-6 py-3 items-center border-t border-white/5 hover:bg-accent/30 transition-colors group"
                >
                  <div className="col-span-1">
                    <input
                      type="checkbox"
                      checked={selectedRecIds.has(word.id)}
                      onChange={() => toggleRecSelect(word.id)}
                      className="w-4 h-4 accent-primary"
                    />
                  </div>
                  <div className="col-span-4"><span className="text-base font-bold text-primary">{word.english}</span></div>
                  <div className="col-span-4"><span className="text-sm">{word.chinese}</span></div>
                  <div className="col-span-2"><Badge variant="secondary" className="text-[10px]">{word.level}</Badge></div>
                  <div className="col-span-1 flex justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-primary hover:text-primary h-8 text-xs"
                      onClick={() => handleAddRecommended(word.id)}
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      添加
                    </Button>
                  </div>
                </motion.div>
              ))
            )}
          </div>

          <div className="mt-6 text-xs text-muted-foreground">
            共 {filteredRecommended.length} 个推荐单词（已过滤你已有的单词）
          </div>
        </>
      )}
      {/* Edit Word Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="bg-card border-white/5">
          <DialogHeader>
            <DialogTitle>编辑单词</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">英文单词</label>
              <Input value={editEnglish} onChange={(e) => setEditEnglish(e.target.value)} className="bg-background border-white/10" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">中文意思</label>
              <Input value={editChinese} onChange={(e) => setEditChinese(e.target.value)} className="bg-background border-white/10" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">级别</label>
              <div className="flex gap-2">
                {(["A1", "A2", "B1", "B2"] as const).map((l) => (
                  <button key={l} onClick={() => setEditLevel(l)} className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${editLevel === l ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>{l}</button>
                ))}
              </div>
            </div>
            <Button onClick={handleEditWord} className="w-full h-12 rounded-xl tonal-gradient font-bold border-none" disabled={!editEnglish.trim() || !editChinese.trim()}>保存</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
