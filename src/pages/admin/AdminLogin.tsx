import { useState, type FormEvent } from "react";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface AdminLoginProps {
  onLogin: (token: string) => void;
}

export function AdminLogin({ onLogin }: AdminLoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.login(username, password);
      localStorage.setItem("admin_token", res.token);
      onLogin(res.token);
    } catch (err: any) {
      setError(err.message || "登录失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-6 bg-card p-8 rounded-xl border border-white/5">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold bg-gradient-to-br from-[#4f46e5] to-[#c3c0ff] bg-clip-text text-transparent">
            邪修英语
          </h1>
          <p className="text-lg font-semibold">管理后台</p>
          <p className="text-muted-foreground text-sm">请输入管理员账号和密码</p>
        </div>
        {error && <p className="text-red-400 text-sm text-center">{error}</p>}
        <div className="space-y-4">
          <Input placeholder="用户名" value={username} onChange={(e) => setUsername(e.target.value)} />
          <Input type="password" placeholder="密码" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "登录中..." : "登录"}
        </Button>
      </form>
    </div>
  );
}
