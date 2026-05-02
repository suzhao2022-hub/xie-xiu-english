import { useState, useEffect } from "react";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";

export function UserManager() {
  const [users, setUsers] = useState<any[]>([]);

  const fetchUsers = () => api.getAdminUsers().then(setUsers);
  useEffect(() => { fetchUsers(); }, []);

  const handleDelete = async (user: any) => {
    if (user.is_admin) { alert("不能删除管理员"); return; }
    if (!confirm(`确定删除用户 ${user.username} 及其所有数据？`)) return;
    try {
      await fetch(`/api/admin/users/${user.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('admin_token')}` },
      });
      fetchUsers();
    } catch (err) { console.error(err); }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold">用户管理</h2>
      <div className="bg-card rounded-xl border border-white/5 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/5 text-muted-foreground text-xs uppercase tracking-widest">
              <th className="p-3 text-left">用户名</th>
              <th className="p-3 text-left">角色</th>
              <th className="p-3 text-left">注册时间</th>
              <th className="p-3 text-right">操作</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-white/5 hover:bg-accent/30">
                <td className="p-3 font-medium">{u.username}</td>
                <td className="p-3">
                  <span className={`text-xs px-2 py-0.5 rounded ${u.is_admin ? "bg-primary/20 text-primary" : "bg-accent text-muted-foreground"}`}>
                    {u.is_admin ? "管理员" : "用户"}
                  </span>
                </td>
                <td className="p-3 text-muted-foreground text-xs">{u.created_at}</td>
                <td className="p-3 text-right">
                  {!u.is_admin && <Button size="sm" variant="destructive" onClick={() => handleDelete(u)}>删除</Button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {users.length === 0 && <p className="text-muted-foreground text-sm p-6 text-center">暂无用户</p>}
      </div>
    </div>
  );
}
