import { useState, type FormEvent } from "react";
import { api } from "@/src/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface UserLoginProps {
  onLogin: (token: string, username: string) => void;
  onClose: () => void;
}

export function UserLogin({ onLogin, onClose }: UserLoginProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  const usernameTooShort = mode === "register" && username.length > 0 && username.length < 3;
  const passwordTooShort = mode === "register" && password.length > 0 && password.length < 6;
  const passwordMismatch = mode === "register" && confirmPassword.length > 0 && password !== confirmPassword;
  const hasValidationErrors = usernameTooShort || passwordTooShort || passwordMismatch;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (mode === "register" && password !== confirmPassword) {
      setError("两次密码不一致");
      return;
    }

    setLoading(true);
    try {
      const res = mode === "login"
        ? await api.login(username, password)
        : await api.register(username, password);
      localStorage.setItem("user_token", res.token);
      onLogin(res.token, res.username);
    } catch (err: any) {
      setError(err.message || "操作失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm space-y-6 bg-card p-8 rounded-xl border border-white/5 shadow-2xl"
      >
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold">
            {mode === "login" ? "登录" : "注册"}
          </h2>
          <p className="text-muted-foreground text-sm">
            {mode === "login" ? "登录后同步你的学习数据" : "注册账号开始学习之旅"}
          </p>
        </div>

        {error && <p className="text-red-400 text-sm text-center">{error}</p>}

        <div className="space-y-4">
          <div>
            <Input
              placeholder="用户名"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoFocus
            />
            {usernameTooShort && <p className="text-red-400 text-xs mt-1">至少3个字符</p>}
          </div>
          <div>
            <Input
              type="password"
              placeholder="密码"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {passwordTooShort && <p className="text-red-400 text-xs mt-1">至少6个字符</p>}
          </div>
          {mode === "register" && (
            <div>
              <Input
                type="password"
                placeholder="确认密码"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              {passwordMismatch && <p className="text-red-400 text-xs mt-1">两次密码不一致</p>}
            </div>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={loading || hasValidationErrors}>
          {loading ? "处理中..." : mode === "login" ? "登录" : "注册"}
        </Button>

        {mode === "login" && (
          <div className="text-center">
            {showForgot ? (
              <p className="text-xs text-muted-foreground">请联系管理员重置密码</p>
            ) : (
              <button type="button" onClick={() => setShowForgot(true)} className="text-xs text-muted-foreground hover:text-primary">
                忘记密码？
              </button>
            )}
          </div>
        )}

        <div className="text-center text-sm">
          {mode === "login" ? (
            <span className="text-muted-foreground">
              没有账号？
              <button type="button" onClick={() => { setMode("register"); setError(""); }} className="text-primary hover:underline ml-1">
                注册
              </button>
            </span>
          ) : (
            <span className="text-muted-foreground">
              已有账号？
              <button type="button" onClick={() => { setMode("login"); setError(""); }} className="text-primary hover:underline ml-1">
                登录
              </button>
            </span>
          )}
        </div>
      </form>
    </div>
  );
}
