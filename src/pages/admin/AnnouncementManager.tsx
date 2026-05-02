import { useState, useEffect } from "react";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function AnnouncementManager() {
  const [items, setItems] = useState<any[]>([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const fetchItems = () => api.getAnnouncements().then(setItems);
  useEffect(() => { fetchItems(); }, []);

  const handleCreate = async () => {
    if (!title.trim() || !content.trim()) return;
    await api.createAnnouncement({ title, content });
    setTitle(""); setContent("");
    fetchItems();
  };

  const handleToggle = async (item: any) => {
    await api.updateAnnouncement(item.id, { active: item.active ? 0 : 1 });
    fetchItems();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确定删除此公告？")) return;
    await api.deleteAnnouncement(id);
    fetchItems();
  };

  const handleSaveEdit = async (id: string) => {
    await api.updateAnnouncement(id, { title: editTitle, content: editContent });
    setEditingId(null);
    fetchItems();
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">公告管理</h2>
      <div className="bg-card p-6 rounded-xl border border-white/5 space-y-4">
        <h3 className="font-semibold">新建公告</h3>
        <Input placeholder="标题" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="w-full bg-background border border-white/10 rounded-lg p-3 text-sm resize-none h-24 focus:outline-none focus:ring-1 focus:ring-primary"
          placeholder="内容" value={content} onChange={(e) => setContent(e.target.value)} />
        <Button onClick={handleCreate}>发布</Button>
      </div>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="bg-card p-5 rounded-xl border border-white/5">
            {editingId === item.id ? (
              <div className="space-y-3">
                <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                <textarea className="w-full bg-background border border-white/10 rounded-lg p-3 text-sm resize-none h-20 focus:outline-none focus:ring-1 focus:ring-primary"
                  value={editContent} onChange={(e) => setEditContent(e.target.value)} />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => handleSaveEdit(item.id)}>保存</Button>
                  <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>取消</Button>
                </div>
              </div>
            ) : (
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold">{item.title}</h4>
                    <span className={`text-xs px-2 py-0.5 rounded ${item.active ? "bg-green-500/20 text-green-400" : "bg-accent text-muted-foreground"}`}>
                      {item.active ? "活跃" : "已关闭"}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-sm mt-1">{item.content}</p>
                  <p className="text-xs text-muted-foreground mt-2">{item.created_at}</p>
                </div>
                <div className="flex gap-2 ml-4">
                  <Button size="sm" variant="outline" onClick={() => { setEditingId(item.id); setEditTitle(item.title); setEditContent(item.content); }}>编辑</Button>
                  <Button size="sm" variant="outline" onClick={() => handleToggle(item)}>{item.active ? "关闭" : "启用"}</Button>
                  <Button size="sm" variant="destructive" onClick={() => handleDelete(item.id)}>删除</Button>
                </div>
              </div>
            )}
          </div>
        ))}
        {items.length === 0 && <p className="text-muted-foreground text-sm text-center py-6">暂无公告</p>}
      </div>
    </div>
  );
}
