import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { Save, TestTube, Eye, EyeOff, CheckCircle2, AlertCircle, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { api } from "@/src/lib/api";

interface SettingsViewProps {
  isLoggedIn?: boolean;
  isAdmin?: boolean;
  onRequireLogin?: () => boolean;
}

export function SettingsView({ isLoggedIn, isAdmin, onRequireLogin }: SettingsViewProps) {
  // AI 配置
  const [aiProvider, setAiProvider] = useState("openai");
  const [aiApiKey, setAiApiKey] = useState("");
  const [aiModel, setAiModel] = useState("gpt-4");
  const [aiBaseUrl, setAiBaseUrl] = useState("");
  const [showAiKey, setShowAiKey] = useState(false);

  // TTS 配置
  const [ttsProvider, setTtsProvider] = useState("edge-tts");
  const [ttsVoice, setTtsVoice] = useState("en-US-AriaNeural");
  const [ttsApiKey, setTtsApiKey] = useState("");
  const [showTtsKey, setShowTtsKey] = useState(false);

  // 学习设置
  const [dailyWordCount, setDailyWordCount] = useState(50);
  const [defaultLevel, setDefaultLevel] = useState("A1");

  // 测试状态
  const [aiTestStatus, setAiTestStatus] = useState<"idle" | "testing" | "success" | "error">("idle");
  const [ttsTestStatus, setTtsTestStatus] = useState<"idle" | "testing" | "success" | "error">("idle");

  // 保存状态
  const [saved, setSaved] = useState(false);

  // 用户名（用于改密码）
  const [currentUsername, setCurrentUsername] = useState("");

  // 改密码状态
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [pwdSaved, setPwdSaved] = useState(false);
  const [showOldPwd, setShowOldPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);

  // 加载已有配置
  useEffect(() => {
    api.getConfig().then((config) => {
      if (config.ai_provider) setAiProvider(config.ai_provider);
      if (config.ai_api_key) setAiApiKey(config.ai_api_key);
      if (config.ai_model) setAiModel(config.ai_model);
      if (config.ai_base_url) setAiBaseUrl(config.ai_base_url);
      if (config.tts_provider) setTtsProvider(config.tts_provider);
      if (config.tts_voice) setTtsVoice(config.tts_voice);
      if (config.tts_api_key) setTtsApiKey(config.tts_api_key);
      if (config.daily_word_count) setDailyWordCount(Number(config.daily_word_count));
      if (config.default_level) setDefaultLevel(config.default_level);
    }).catch(err => console.error('Failed to load config:', err));

    if (isLoggedIn) {
      api.getMe().then((res) => {
        setCurrentUsername(res.username);
      }).catch(() => {});
    }
  }, [isLoggedIn]);

  const handleSave = async () => {
    if (onRequireLogin && !onRequireLogin()) return;
    try {
      await api.saveConfig({
        ai: { provider: aiProvider, apiKey: aiApiKey, model: aiModel, baseUrl: aiBaseUrl },
        tts: { provider: ttsProvider, voice: ttsVoice, apiKey: ttsApiKey },
        learning: { dailyWordCount, defaultLevel },
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Save failed:', err);
    }
  };

  const handleTestAi = async () => {
    if (onRequireLogin && !onRequireLogin()) return;
    setAiTestStatus("testing");
    try {
      await api.testAi({
        provider: aiProvider,
        apiKey: aiApiKey,
        model: aiModel,
        baseUrl: aiBaseUrl,
      });
      setAiTestStatus("success");
      setTimeout(() => setAiTestStatus("idle"), 3000);
    } catch {
      setAiTestStatus("error");
      setTimeout(() => setAiTestStatus("idle"), 3000);
    }
  };

  const handleTestTts = async () => {
    if (onRequireLogin && !onRequireLogin()) return;
    setTtsTestStatus("testing");
    try {
      await api.testTts({ provider: ttsProvider, voice: ttsVoice, apiKey: ttsApiKey });
      setTtsTestStatus("success");
      setTimeout(() => setTtsTestStatus("idle"), 3000);
    } catch {
      setTtsTestStatus("error");
      setTimeout(() => setTtsTestStatus("idle"), 3000);
    }
  };

  const handleChangePassword = async () => {
    setPwdError("");
    if (!oldPassword || !newPassword || !confirmPassword) {
      setPwdError("请填写所有字段");
      return;
    }
    if (newPassword.length < 6) {
      setPwdError("新密码至少6个字符");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdError("两次密码不一致");
      return;
    }
    if (onRequireLogin && !onRequireLogin()) return;
    try {
      await api.changePassword(currentUsername, oldPassword, newPassword);
      setPwdSaved(true);
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setTimeout(() => setPwdSaved(false), 3000);
    } catch (err: any) {
      setPwdError(err.message || "修改失败");
    }
  };

  const voices = [
    { id: "en-US-AriaNeural", label: "Aria (女声，自然)" },
    { id: "en-US-GuyNeural", label: "Guy (男声，自然)" },
    { id: "en-US-JennyNeural", label: "Jenny (女声，友好)" },
    { id: "en-GB-SoniaNeural", label: "Sonia (英式女声)" },
  ];

  return (
    <div className="max-w-3xl mx-auto px-8 py-10">
      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight mb-2">设置</h1>
        <p className="text-muted-foreground font-medium">
          {isAdmin ? "配置 AI、语音合成和学习参数" : "配置学习参数和修改密码"}
        </p>
      </header>

      <div className="space-y-8">
        {/* AI 配置 - 仅管理员可见 */}
        {isAdmin && (
          <section className="bg-card rounded-xl border border-white/5 p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">AI 配置</h2>
              <Badge variant="secondary" className="text-[10px]">
                用于生成文章
              </Badge>
            </div>

            <div className="space-y-4">
              {/* 提供商 */}
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">
                  提供商
                </label>
                <div className="flex gap-2">
                  {[
                    { id: "openai", label: "OpenAI" },
                    { id: "claude", label: "Claude" },
                    { id: "custom", label: "自定义" },
                  ].map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setAiProvider(p.id)}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                        aiProvider === p.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* API Key */}
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">
                  API Key
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Input
                      type={showAiKey ? "text" : "password"}
                      value={aiApiKey}
                      onChange={(e) => setAiApiKey(e.target.value)}
                      placeholder="sk-..."
                      className="bg-background border-white/10 pr-10"
                    />
                    <button
                      onClick={() => setShowAiKey(!showAiKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showAiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <Button
                    variant="outline"
                    onClick={handleTestAi}
                    disabled={aiTestStatus === "testing"}
                    className="border-white/10 shrink-0"
                  >
                    {aiTestStatus === "testing" ? (
                      "测试中..."
                    ) : aiTestStatus === "success" ? (
                      <span className="flex items-center gap-1 text-emerald-400">
                        <CheckCircle2 className="w-4 h-4" /> 连接成功
                      </span>
                    ) : aiTestStatus === "error" ? (
                      <span className="flex items-center gap-1 text-destructive">
                        <AlertCircle className="w-4 h-4" /> 连接失败
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <TestTube className="w-4 h-4" /> 测试连接
                      </span>
                    )}
                  </Button>
                </div>
              </div>

              {/* 模型 */}
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">
                  模型
                </label>
                <Input
                  value={aiModel}
                  onChange={(e) => setAiModel(e.target.value)}
                  placeholder="gpt-4"
                  className="bg-background border-white/10"
                />
              </div>

              {/* 自定义地址 */}
              {aiProvider === "custom" && (
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">
                    自定义 API 地址
                  </label>
                  <Input
                    value={aiBaseUrl}
                    onChange={(e) => setAiBaseUrl(e.target.value)}
                    placeholder="https://api.example.com/v1"
                    className="bg-background border-white/10"
                  />
                </div>
              )}
            </div>
          </section>
        )}

        {/* TTS 配置 - 仅管理员可见 */}
        {isAdmin && (
          <section className="bg-card rounded-xl border border-white/5 p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">TTS 配置</h2>
              <Badge variant="secondary" className="text-[10px]">
                用于生成朗读音频
              </Badge>
            </div>

            <div className="space-y-4">
              {/* 提供商 */}
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">
                  提供商
                </label>
                <div className="flex gap-2">
                  {[
                    { id: "edge-tts", label: "Edge TTS (免费)" },
                    { id: "openai-tts", label: "OpenAI TTS" },
                  ].map((p) => (
                    <button
                      key={p.id}
                      onClick={() => setTtsProvider(p.id)}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                        ttsProvider === p.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 语音选择 */}
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">
                  语音
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {voices.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => setTtsVoice(v.id)}
                      className={`px-4 py-3 rounded-lg text-sm text-left transition-all ${
                        ttsVoice === v.id
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* OpenAI TTS Key */}
              {ttsProvider === "openai-tts" && (
                <div>
                  <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">
                    OpenAI API Key
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Input
                        type={showTtsKey ? "text" : "password"}
                        value={ttsApiKey}
                        onChange={(e) => setTtsApiKey(e.target.value)}
                        placeholder="sk-..."
                        className="bg-background border-white/10 pr-10"
                      />
                      <button
                        onClick={() => setShowTtsKey(!showTtsKey)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showTtsKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <Button
                      variant="outline"
                      onClick={handleTestTts}
                      disabled={ttsTestStatus === "testing"}
                      className="border-white/10 shrink-0"
                    >
                      {ttsTestStatus === "testing" ? (
                        "测试中..."
                      ) : ttsTestStatus === "success" ? (
                        <span className="flex items-center gap-1 text-emerald-400">
                          <CheckCircle2 className="w-4 h-4" /> 成功
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <TestTube className="w-4 h-4" /> 测试
                        </span>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* 学习设置 */}
        <section className="bg-card rounded-xl border border-white/5 p-6 space-y-6">
          <h2 className="text-lg font-bold">学习设置</h2>

          <div className="space-y-4">
            {/* 每日新词数 */}
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">
                每日新单词数
              </label>
              <div className="flex gap-2">
                {[10, 30, 50, 100].map((count) => (
                  <button
                    key={count}
                    onClick={() => setDailyWordCount(count)}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                      dailyWordCount === count
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {count}
                  </button>
                ))}
              </div>
            </div>

            {/* 默认级别 */}
            <div>
              <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">
                默认级别
              </label>
              <div className="flex gap-2">
                {["A1", "A2", "B1", "B2"].map((l) => (
                  <button
                    key={l}
                    onClick={() => setDefaultLevel(l)}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                      defaultLevel === l
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 改密码 - 登录用户可见 */}
        {isLoggedIn && (
          <section className="bg-card rounded-xl border border-white/5 p-6 space-y-6">
            <div className="flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-bold">修改密码</h2>
            </div>

            {pwdError && <p className="text-red-400 text-sm">{pwdError}</p>}
            {pwdSaved && <p className="text-emerald-400 text-sm">密码修改成功！</p>}

            <div className="space-y-4">
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">原密码</label>
                <div className="relative">
                  <Input
                    type={showOldPwd ? "text" : "password"}
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder="输入原密码"
                    className="bg-background border-white/10 pr-10"
                  />
                  <button
                    onClick={() => setShowOldPwd(!showOldPwd)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showOldPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">新密码</label>
                <div className="relative">
                  <Input
                    type={showNewPwd ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="至少6个字符"
                    className="bg-background border-white/10 pr-10"
                  />
                  <button
                    onClick={() => setShowNewPwd(!showNewPwd)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="text-xs text-muted-foreground uppercase tracking-widest mb-2 block">确认新密码</label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="再次输入新密码"
                  className="bg-background border-white/10"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button onClick={handleChangePassword} className="rounded-full px-8 h-12 tonal-gradient font-bold border-none">
                修改密码
              </Button>
            </div>
          </section>
        )}

        {/* 保存按钮 */}
        <div className="flex justify-end">
          <Button
            onClick={handleSave}
            className="rounded-full px-8 h-12 tonal-gradient font-bold border-none"
          >
            {saved ? (
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5" /> 已保存
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Save className="w-5 h-5" /> 保存设置
              </span>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
