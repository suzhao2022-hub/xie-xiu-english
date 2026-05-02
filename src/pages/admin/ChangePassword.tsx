import { useState, type FormEvent } from "react";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ChangePassword() {
  const [oldPwd, setOldPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(""); setErr("");
    if (newPwd !== confirmPwd) { setErr("两次输入的新密码不一致"); return; }
    if (newPwd.length < 6) { setErr("新密码至少6位"); return; }
    try {
      await api.changePassword("admin", oldPwd, newPwd);
      setMsg("密码修改成功");
      setOldPwd(""); setNewPwd(""); setConfirmPwd("");
    } catch (e: any) { setErr(e.message); }
  };

  return (
    <div className="space-y-6 max-w-md">
      <h2 className="text-2xl font-bold">修改密码</h2>
      <form onSubmit={handleSubmit} className="bg-card p-6 rounded-xl border border-white/5 space-y-4">
        {msg && <p className="text-green-400 text-sm">{msg}</p>}
        {err && <p className="text-red-400 text-sm">{err}</p>}
        <Input type="password" placeholder="原密码" value={oldPwd} onChange={(e) => setOldPwd(e.target.value)} />
        <Input type="password" placeholder="新密码" value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
        <Input type="password" placeholder="确认新密码" value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} />
        <Button type="submit">修改密码</Button>
      </form>
    </div>
  );
}
