import { useState, useEffect, useRef, type ChangeEvent } from "react";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface PageForm { image: string; text: string; translation: string; }

export function ArticleManager() {
  const [articles, setArticles] = useState<any[]>([]);
  const [tab, setTab] = useState<"list" | "add" | "import" | "ai">("list");

  // Manual add
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [level, setLevel] = useState("A1");
  const [pages, setPages] = useState<PageForm[]>([{ image: "", text: "", translation: "" }]);
  const [addMsg, setAddMsg] = useState("");

  // Import
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importResult, setImportResult] = useState("");

  // AI
  const [aiTopic, setAiTopic] = useState("");
  const [aiLevel, setAiLevel] = useState("A1");
  const [aiWordCount, setAiWordCount] = useState(200);
  const [aiLoading, setAiLoading] = useState(false);

  const fetchArticles = () => api.getAdminArticles().then(setArticles).catch(console.error);
  useEffect(() => { fetchArticles(); }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("确定删除此文章？")) return;
    await api.deleteAdminArticle(id);
    fetchArticles();
  };

  const addPage = () => setPages([...pages, { image: "", text: "", translation: "" }]);
  const removePage = (idx: number) => setPages(pages.filter((_, i) => i !== idx));
  const updatePage = (idx: number, field: keyof PageForm, value: string) => {
    const updated = [...pages];
    updated[idx] = { ...updated[idx], [field]: value };
    setPages(updated);
  };

  const handleManualAdd = async () => {
    if (!title.trim() || pages.some(p => !p.text.trim())) {
      setAddMsg("请填写标题和每页文本");
      return;
    }
    try {
      await api.createArticleManual({ title, description: desc, level, pages });
      setAddMsg("添加成功");
      setTitle(""); setDesc(""); setLevel("A1");
      setPages([{ image: "", text: "", translation: "" }]);
      fetchArticles();
      setTimeout(() => setAddMsg(""), 2000);
    } catch (err: any) { setAddMsg(err.message); }
  };

  const handleFileImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();

    try {
      if (file.name.endsWith('.json')) {
        const data = JSON.parse(text);
        const articlesToImport = Array.isArray(data) ? data : [data];
        let count = 0;
        for (const a of articlesToImport) {
          if (a.title && a.pages) {
            await api.createArticleManual({
              title: a.title,
              description: a.description || "",
              level: a.level || level,
              pages: a.pages,
            });
            count++;
          }
        }
        setImportResult(`成功导入 ${count} 篇文章`);
      } else {
        // .txt: treat as single article, split into pages by double newline
        const chunks = text.split(/\n\n+/).filter(c => c.trim());
        const pageList: PageForm[] = chunks.map((chunk) => ({
          image: "",
          text: chunk.trim(),
          translation: "",
        }));
        if (pageList.length > 0) {
          await api.createArticleManual({
            title: file.name.replace(/\.\w+$/, ""),
            description: "从文件导入",
            level,
            pages: pageList,
          });
          setImportResult("成功导入 1 篇文章");
        }
      }
      fetchArticles();
    } catch (err: any) {
      setImportResult(`导入失败: ${err.message}`);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleAiGenerate = async () => {
    if (!aiTopic.trim()) return;
    setAiLoading(true);
    try {
      await api.generateArticle({ level: aiLevel, topic: aiTopic, wordCount: aiWordCount });
      setAiTopic("");
      fetchArticles();
    } catch (err: any) {
      alert(`AI 生成失败: ${err.message}`);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">文章管理</h2>

      <div className="flex gap-2">
        {[
          { id: "list", label: "文章列表" },
          { id: "add", label: "手动添加" },
          { id: "import", label: "文件导入" },
          { id: "ai", label: "AI 生成" },
        ].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id as any)}
            className={`text-sm px-4 py-2 rounded-lg transition-colors ${tab === t.id ? "bg-primary text-primary-foreground" : "bg-accent text-muted-foreground hover:text-foreground"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "list" && (
        <div className="bg-card rounded-xl border border-white/5 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 text-muted-foreground text-xs uppercase tracking-widest">
                <th className="p-3 text-left">标题</th><th className="p-3 text-left">级别</th>
                <th className="p-3 text-left">页数</th><th className="p-3 text-left">状态</th>
                <th className="p-3 text-left">用户</th><th className="p-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {articles.map((a) => (
                <tr key={a.id} className="border-b border-white/5 hover:bg-accent/30">
                  <td className="p-3 font-medium max-w-xs truncate">{a.title}</td>
                  <td className="p-3"><span className="text-xs px-2 py-0.5 rounded bg-accent">{a.level}</span></td>
                  <td className="p-3">{a.word_count} 词</td>
                  <td className="p-3">
                    <span className={`text-xs px-2 py-0.5 rounded ${a.completed ? "bg-green-500/20 text-green-400" : "bg-yellow-500/20 text-yellow-400"}`}>
                      {a.completed ? "已完成" : "进行中"}
                    </span>
                  </td>
                  <td className="p-3 text-xs text-muted-foreground">{a.user_id || a.username}</td>
                  <td className="p-3 text-right">
                    <Button size="sm" variant="destructive" onClick={() => handleDelete(a.id)}>删除</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {articles.length === 0 && <p className="text-muted-foreground text-sm p-6 text-center">暂无文章</p>}
        </div>
      )}

      {tab === "add" && (
        <div className="bg-card p-6 rounded-xl border border-white/5 space-y-4 max-w-2xl">
          <h3 className="font-semibold">手动添加文章</h3>
          {addMsg && <p className={addMsg.includes("成功") ? "text-green-400 text-sm" : "text-red-400 text-sm"}>{addMsg}</p>}
          <Input placeholder="文章标题" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input placeholder="文章描述" value={desc} onChange={(e) => setDesc(e.target.value)} />
          <div>
            <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">级别</label>
            <div className="flex gap-2">
              {["A1", "A2", "B1", "B2"].map((l) => (
                <button key={l} onClick={() => setLevel(l)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${level === l ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <label className="text-xs text-muted-foreground uppercase tracking-widest">页面内容</label>
            {pages.map((p, i) => (
              <div key={i} className="bg-background p-4 rounded-lg border border-white/5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">第 {i + 1} 页</span>
                  {pages.length > 1 && <Button size="sm" variant="ghost" className="text-destructive" onClick={() => removePage(i)}>删除</Button>}
                </div>
                <Input placeholder="图片 URL（可选）" value={p.image} onChange={(e) => updatePage(i, "image", e.target.value)} />
                <textarea className="w-full bg-card border border-white/10 rounded-lg p-2 text-sm resize-none h-20 focus:outline-none focus:ring-1 focus:ring-primary"
                  placeholder="英文文本" value={p.text} onChange={(e) => updatePage(i, "text", e.target.value)} />
                <Input placeholder="中文翻译" value={p.translation} onChange={(e) => updatePage(i, "translation", e.target.value)} />
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={addPage}>+ 添加页面</Button>
          </div>
          <Button onClick={handleManualAdd}>添加文章</Button>
        </div>
      )}

      {tab === "import" && (
        <div className="bg-card p-6 rounded-xl border border-white/5 space-y-4 max-w-lg">
          <h3 className="font-semibold">文件导入文章</h3>
          <p className="text-sm text-muted-foreground">
            支持 <code className="bg-secondary px-1 rounded">.json</code>（文章结构）和
            <code className="bg-secondary px-1 rounded ml-1">.txt</code>（纯文本，按空行分页）
          </p>
          <input ref={fileInputRef} type="file" accept=".json,.txt" onChange={handleFileImport}
            className="block w-full text-sm text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90" />
          {importResult && <p className={`text-sm ${importResult.includes("成功") ? "text-green-400" : "text-red-400"}`}>{importResult}</p>}
        </div>
      )}

      {tab === "ai" && (
        <div className="bg-card p-6 rounded-xl border border-white/5 space-y-4 max-w-lg">
          <h3 className="font-semibold">AI 生成文章</h3>
          <Input placeholder="主题（如：旅行、冒险、日常）" value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} />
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
            <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">词数</label>
            <div className="flex gap-2">
              {[200, 400, 600].map((c) => (
                <button key={c} onClick={() => setAiWordCount(c)}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold transition-all ${aiWordCount === c ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                  {c} 词
                </button>
              ))}
            </div>
          </div>
          <Button onClick={handleAiGenerate} disabled={aiLoading || !aiTopic.trim()}>
            {aiLoading ? "生成中..." : "开始生成"}
          </Button>
        </div>
      )}
    </div>
  );
}
