import { useState, useEffect } from "react";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";

const LOG_TYPES = ["all", "api", "ai", "tts", "error", "system"] as const;

export function LogViewer() {
  const [logs, setLogs] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState<string>("all");
  const [offset, setOffset] = useState(0);
  const limit = 50;

  const fetchLogs = async () => {
    const params: any = { limit, offset };
    if (filter !== "all") params.type = filter;
    const res = await api.getLogs(params);
    setLogs(res.logs);
    setTotal(res.total);
  };

  useEffect(() => { fetchLogs(); }, [filter, offset]);

  const handleClear = async () => {
    if (!confirm("确定要清空所有日志吗？")) return;
    await api.clearLogs();
    setLogs([]);
    setTotal(0);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">系统日志</h2>
        <Button variant="destructive" size="sm" onClick={handleClear}>清空日志</Button>
      </div>
      <div className="flex gap-2">
        {LOG_TYPES.map((t) => (
          <button key={t} onClick={() => { setFilter(t); setOffset(0); }}
            className={`text-xs px-3 py-1 rounded-full transition-colors ${filter === t ? "bg-primary text-primary-foreground" : "bg-accent text-muted-foreground hover:text-foreground"}`}>
            {t === "all" ? "全部" : t.toUpperCase()}
          </button>
        ))}
      </div>
      <div className="bg-card rounded-xl border border-white/5 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5 text-muted-foreground text-xs uppercase tracking-widest">
              <th className="p-3 text-left">类型</th><th className="p-3 text-left">消息</th><th className="p-3 text-left">时间</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b border-white/5 hover:bg-accent/30">
                <td className="p-3"><span className="text-xs px-2 py-0.5 rounded bg-accent">{log.type}</span></td>
                <td className="p-3 truncate max-w-md">{log.message}</td>
                <td className="p-3 text-muted-foreground text-xs whitespace-nowrap">{log.created_at}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {logs.length === 0 && <p className="text-muted-foreground text-sm p-6 text-center">暂无日志</p>}
      </div>
      {total > limit && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))}>上一页</Button>
          <span className="text-sm text-muted-foreground py-1">{offset + 1}-{Math.min(offset + limit, total)} / {total}</span>
          <Button variant="outline" size="sm" disabled={offset + limit >= total} onClick={() => setOffset(offset + limit)}>下一页</Button>
        </div>
      )}
    </div>
  );
}
