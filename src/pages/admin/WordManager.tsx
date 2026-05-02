import { useState, useEffect, useRef, type ChangeEvent } from "react";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function WordManager() {
  const [words, setWords] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [tab, setTab] = useState<"list" | "add" | "import" | "ai">("list");

  // Add form
  const [newEnglish, setNewEnglish] = useState("");
  const [newChinese, setNewChinese] = useState("");
  const [newLevel, setNewLevel] = useState("A1");
  const [addMsg, setAddMsg] = useState("");

  // Import
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importLevel, setImportLevel] = useState("A1");
  const [importResult, setImportResult] = useState("");

  // AI generate
  const [aiTopic, setAiTopic] = useState("");
  const [aiLevel, setAiLevel] = useState("A1");
  const [aiCount, setAiCount] = useState(20);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiPreview, setAiPreview] = useState<any[]>([]);

  const fetchWords = () => {
    const params: any = {};
    if (levelFilter !== "all") params.level = levelFilter;
    if (search) params.search = search;
    api.getAdminWords(params).then(setWords).catch(console.error);
  };

  useEffect(() => { fetchWords(); }, [levelFilter]);

  const handleAdd = async () => {
    if (!newEnglish.trim() || !newChinese.trim()) return;
    try {
      await api.addAdminWord({ english: newEnglish, chinese: newChinese, level: newLevel });
      setAddMsg("添加成功");
      setNewEnglish(""); setNewChinese("");
      fetchWords();
      setTimeout(() => setAddMsg(""), 2000);
    } catch (err: any) { setAddMsg(err.message); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确定删除？")) return;
    await api.deleteAdminWord(id);
    fetchWords();
  };

  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.trim().split("\n");
    const wordsToImport: any[] = [];

    if (file.name.endsWith('.csv')) {
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        // Skip header
        if (i === 0 && (line.toLowerCase().includes('english') || line.toLowerCase().includes('英文'))) continue;
        const parts = line.split(',');
        if (parts.length >= 2) {
          wordsToImport.push({
            english: parts[0].trim(),
            chinese: parts[1].trim(),
            level: parts[2]?.trim() || importLevel,
          });
        }
      }
    } else {
      // .txt: each line "english chinese"
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        const spaceIdx = trimmed.search(/\s/);
        if (spaceIdx > 0) {
          wordsToImport.push({
            english: trimmed.slice(0, spaceIdx).trim(),
            chinese: trimmed.slice(spaceIdx + 1).trim(),
            level: importLevel,
          });
        }
      }
    }

    if (wordsToImport.length === 0) {
      setImportResult("未解析到有效数据");
      return;
    }

    try {
      const res = await api.batchImportWords(wordsToImport);
      setImportResult(`成功导入 ${res.imported} 个单词`);
      fetchWords();
    } catch (err: any) {
      setImportResult(`导入失败: ${err.message}`);
    }

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleAiGenerate = async () => {
    if (!aiTopic.trim()) return;
    setAiLoading(true);
    setAiPreview([]);
    try {
      const res = await api.generateWords({ topic: aiTopic, level: aiLevel, count: aiCount });
      setAiPreview(res.words || []);
    } catch (err: any) {
      alert(`AI 生成失败: ${err.message}`);
    } finally {
      setAiLoading(false);
    }
  };

  const handleAiSave = async () => {
    if (aiPreview.length === 0) return;
    try {
      await api.batchImportWords(aiPreview.map((w: any) => ({ ...w, level: w.level || aiLevel })));
      setAiPreview([]);
      setAiTopic("");
      fetchWords();
      alert(`成功保存 ${aiPreview.length} 个单词`);
    } catch (err: any) {
      alert(`保存失败: ${err.message}`);
    }
  };

  const filtered = words.filter((w) =>
    !search || w.english?.toLowerCase().includes(search.toLowerCase()) || w.chinese?.includes(search)
  );

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">单词管理</h2>

      <div className="flex gap-2">
        {[
          { id: "list", label: "单词列表" },
          { id: "add", label: "手动添加" },
          { id: "import", label: "批量导入" },
          { id: "ai", label: "AI 生成" },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id as any)}
            className={`text-sm px-4 py-2 rounded-lg transition-colors ${tab === t.id ? "bg-primary text-primary-foreground" : "bg-accent text-muted-foreground hover:text-foreground"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "list" && (
        <div className="space-y-4">
          <div className="flex gap-4">
            <Input placeholder="搜索单词..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs"
              onKeyDown={(e) => e.key === 'Enter' && fetchWords()} />
            <div className="flex gap-2">
              {["all", "A1", "A2", "B1", "B2"].map((l) => (
                <button key={l} onClick={() => setLevelFilter(l)}
                  className={`px-3 py-1 rounded-lg text-sm ${levelFilter === l ? "bg-primary text-primary-foreground" : "bg-accent text-muted-foreground"}`}>
                  {l === "all" ? "全部" : l}
                </button>
              ))}
            </div>
            <span className="text-muted-foreground text-sm py-1">共 {filtered.length} 个</span>
          </div>
          <div className="bg-card rounded-xl border border-white/5 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 text-muted-foreground text-xs uppercase tracking-widest">
                  <th className="p-3 text-left">英文</th><th className="p-3 text-left">中文</th>
                  <th className="p-3 text-left">级别</th><th className="p-3 text-left">状态</th>
                  <th className="p-3 text-left">用户</th><th className="p-3 text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 100).map((w) => (
                  <tr key={w.id} className="border-b border-white/5 hover:bg-accent/30">
                    <td className="p-3 font-medium">{w.english}</td>
                    <td className="p-3 text-muted-foreground">{w.chinese}</td>
                    <td className="p-3"><span className="text-xs px-2 py-0.5 rounded bg-accent">{w.level}</span></td>
                    <td className="p-3"><span className="text-xs px-2 py-0.5 rounded bg-accent">{w.status}</span></td>
                    <td className="p-3 text-xs text-muted-foreground">{w.user_id || w.username}</td>
                    <td className="p-3 text-right">
                      <Button size="sm" variant="destructive" onClick={() => handleDelete(w.id)}>删除</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && <p className="text-muted-foreground text-sm p-6 text-center">暂无单词</p>}
          </div>
        </div>
      )}

      {tab === "add" && (
        <div className="bg-card p-6 rounded-xl border border-white/5 space-y-4 max-w-lg">
          <h3 className="font-semibold">手动添加单词</h3>
          {addMsg && <p className="text-green-400 text-sm">{addMsg}</p>}
          <Input placeholder="英文单词" value={newEnglish} onChange={(e) => setNewEnglish(e.target.value)} />
          <Input placeholder="中文意思" value={newChinese} onChange={(e) => setNewChinese(e.target.value)} />
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">级别</label>
            <div className="flex gap-2">
              {["A1", "A2", "B1", "B2"].map((l) => (
                <button key={l} onClick={() => setNewLevel(l)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${newLevel === l ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <Button onClick={handleAdd} disabled={!newEnglish.trim() || !newChinese.trim()}>添加</Button>
        </div>
      )}

      {tab === "import" && (
        <div className="bg-card p-6 rounded-xl border border-white/5 space-y-4 max-w-lg">
          <h3 className="font-semibold">批量导入单词</h3>
          <p className="text-sm text-muted-foreground">
            支持 <code className="bg-secondary px-1 rounded">.txt</code>（每行：<code className="bg-secondary px-1 rounded">英文 中文</code>）和
            <code className="bg-secondary px-1 rounded ml-1">.csv</code>（列：english, chinese, level）
          </p>
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">导入级别</label>
            <div className="flex gap-2">
              {["A1", "A2", "B1", "B2"].map((l) => (
                <button key={l} onClick={() => setImportLevel(l)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${importLevel === l ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <input ref={fileInputRef} type="file" accept=".txt,.csv" onChange={handleFileUpload}
            className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90" />
          {importResult && <p className={`text-sm ${importResult.includes("成功") ? "text-green-400" : "text-red-400"}`}>{importResult}</p>}
        </div>
      )}

      {tab === "ai" && (
        <div className="space-y-6">
          <div className="bg-card p-6 rounded-xl border border-white/5 space-y-4 max-w-lg">
            <h3 className="font-semibold">AI 生成单词</h3>
            <Input placeholder="主题（如：旅行、食物、商务）" value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} />
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">级别</label>
              <div className="flex gap-2">
                {["A1", "A2", "B1", "B2"].map((l) => (
                  <button key={l} onClick={() => setAiLevel(l)}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${aiLevel === l ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">数量</label>
              <div className="flex gap-2">
                {[10, 20, 50].map((c) => (
                  <button key={c} onClick={() => setAiCount(c)}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${aiCount === c ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                    {c} 个
                  </button>
                ))}
              </div>
            </div>
            <Button onClick={handleAiGenerate} disabled={aiLoading || !aiTopic.trim()}>
              {aiLoading ? "生成中..." : "开始生成"}
            </Button>
          </div>

          {aiPreview.length > 0 && (
            <div className="bg-card p-6 rounded-xl border border-white/5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">预览 ({aiPreview.length} 个单词)</h3>
                <Button onClick={handleAiSave}>全部保存</Button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {aiPreview.map((w: any, i: number) => (
                  <div key={i} className="bg-background p-3 rounded-lg border border-white/5">
                    <p className="font-bold text-primary">{w.english}</p>
                    <p className="text-sm text-muted-foreground">{w.chinese}</p>
                    <p className="text-xs text-muted-foreground mt-1">{w.level || aiLevel}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
