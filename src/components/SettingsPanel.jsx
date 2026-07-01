"use client";

import {
  motion,
  AnimatePresence,
} from "framer-motion";
import {
  X,
  Settings,
  User,
  Shield,
  FileText,
  Info,
  ExternalLink,
  Sparkles,
} from "lucide-react";
import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";

export default function SettingsPanel({
  isOpen,
  onClose,
}) {
  const [user, setUser] = useState(null);
  const [showLegal, setShowLegal] =
    useState(null); // 'terms' | 'privacy' | null
  const [goal, setGoal] = useState("");
  const [savingGoal, setSavingGoal] =
    useState(false);
  const [goalSaved, setGoalSaved] =
    useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
    });
    fetch("/api/goal")
      .then((r) => r.json())
      .then((d) => {
        if (d?.content) setGoal(d.content);
      })
      .catch(() => {});
  }, []);

  const saveGoal = async () => {
    setSavingGoal(true);
    setGoalSaved(false);
    try {
      const fd = new FormData();
      fd.append("content", goal.trim());
      const r = await fetch("/api/goal", {
        method: "POST",
        body: fd,
      });
      if (r.ok) setGoalSaved(true);
    } catch {
      // noop
    } finally {
      setSavingGoal(false);
    }
  };

  const LegalModal = ({ type, onClose }) => (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-6"
    >
      <div
        className="absolute inset-0 bg-black/90 backdrop-blur-md"
        onClick={onClose}
      />
      <div className="relative w-full max-w-2xl bg-[#0a0a0a] border border-white/10 rounded-3xl p-8 max-h-[80vh] overflow-y-auto custom-scrollbar">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
            {type === "terms" ? (
              <FileText className="text-cyan-400" />
            ) : (
              <Shield className="text-purple-400" />
            )}
            {type === "terms"
              ? "利用規約"
              : "プライバシーポリシー"}
          </h3>
          <button
            onClick={onClose}
            className="p-2 text-white/40 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-4 text-sm text-white/60 leading-relaxed font-light">
          {type === "terms" ? (
            <>
              <p>
                1. サービスの提供: Zero-G
                Journalは、AIを用いた自己解析ジャーナリングサービスを提供します。
              </p>
              <p>
                2. アカウント管理:
                ユーザーは自身のログイン情報を厳重に管理するものとします。
              </p>
              <p>
                3. 禁止事項:
                公序良俗に反する利用や、システムへの過度な負荷をかける行為を禁止します。
              </p>
              <p>
                4. 免責事項:
                本アプリは自己解析を補助するものであり、医学的な診断や助言を提供するものではありません。
              </p>
            </>
          ) : (
            <>
              <p>
                1. データの収集:
                本アプリは、テキストおよび音声データをAI（Gemini
                API）による解析のために収集・利用します。
              </p>
              <p>
                2. セキュリティ:
                収集されたデータはSupabaseのセキュアな環境に保存され、RLS（行単位セキュリティ）により保護されます。
              </p>
              <p>
                3. AIの利用:
                入力データはAIの学習には利用されず、解析とフィードバックの生成にのみ使用されます。
              </p>
              <p>
                4. データの削除:
                ユーザーは自身のデータをいつでも削除する権利を有します。
              </p>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
          />

          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 200,
            }}
            className="fixed left-0 top-0 h-full w-full max-w-sm bg-[#080808]/90 backdrop-blur-2xl border-r border-white/10 z-[70] shadow-2xl flex flex-col"
          >
            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-500/10 text-purple-400">
                  <Settings size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    System
                  </h2>
                  <p className="text-[10px] text-white/40 uppercase tracking-[0.2em]">
                    Configuration
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 rounded-full hover:bg-white/10 text-white/40 hover:text-white transition-all"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {/* Profile Section */}
              <section>
                <h3 className="text-[9px] text-white/20 uppercase tracking-[0.3em] font-bold mb-4 flex items-center gap-2">
                  <User size={10} /> User Profile
                </h3>
                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5">
                  <p className="text-xs text-white/40 mb-1">
                    Authenticated via Email
                  </p>
                  <p className="text-sm text-cyan-400 font-mono truncate">
                    {user?.email || "Scanning..."}
                  </p>
                </div>
              </section>

              {/* Future-Self / Goal */}
              <section>
                <h3 className="text-[9px] text-white/20 uppercase tracking-[0.3em] font-bold mb-4 flex items-center gap-2">
                  <Sparkles size={10} /> なりたい自分 / 長期目標
                </h3>
                <textarea
                  value={goal}
                  onChange={(e) => {
                    setGoal(e.target.value);
                    setGoalSaved(false);
                  }}
                  maxLength={500}
                  placeholder="例: 半年後、副業で月10万を安定して稼ぐ自分。流されず、収益に一番近いことに集中している。"
                  className="w-full h-28 p-3 rounded-xl resize-none bg-white/[0.03] border border-white/10 text-sm text-white outline-none focus:border-purple-500/40 placeholder:text-white/20"
                />
                <button
                  onClick={saveGoal}
                  disabled={
                    savingGoal || !goal.trim()
                  }
                  className="mt-2 w-full py-2.5 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-200 text-sm font-medium hover:bg-purple-500/30 transition-all disabled:opacity-40"
                >
                  {savingGoal
                    ? "保存中..."
                    : goalSaved
                      ? "保存しました ✓"
                      : "目標を保存"}
                </button>
                <p className="mt-2 text-[10px] text-white/30 leading-relaxed">
                  これを元に、記録するたび“未来の自分”が今のあなたを引き戻します。
                </p>
              </section>

              {/* Legal Section */}
              <section>
                <h3 className="text-[9px] text-white/20 uppercase tracking-[0.3em] font-bold mb-4 flex items-center gap-2">
                  <Shield size={10} /> Compliance
                </h3>
                <div className="space-y-2">
                  {[
                    {
                      id: "terms",
                      label: "利用規約",
                      icon: (
                        <FileText size={14} />
                      ),
                    },
                    {
                      id: "privacy",
                      label:
                        "プライバシーポリシー",
                      icon: <Shield size={14} />,
                    },
                  ].map((item) => (
                    <button
                      key={item.id}
                      onClick={() =>
                        setShowLegal(item.id)
                      }
                      className="w-full flex items-center justify-between p-4 rounded-xl bg-white/[0.02] border border-white/5 hover:border-white/20 hover:bg-white/[0.04] transition-all group"
                    >
                      <div className="flex items-center gap-3 text-white/70 group-hover:text-white">
                        {item.icon}
                        <span className="text-sm font-light">
                          {item.label}
                        </span>
                      </div>
                      <ExternalLink
                        size={12}
                        className="text-white/20"
                      />
                    </button>
                  ))}
                </div>
              </section>

              {/* Version Info */}
              <section className="pt-4">
                <div className="flex items-center gap-2 text-white/10">
                  <Info size={14} />
                  <span className="text-[10px] font-mono tracking-tighter uppercase">
                    Zero-G OS v3.6.0 Stable
                  </span>
                </div>
              </section>
            </div>
          </motion.div>

          <AnimatePresence>
            {showLegal && (
              <LegalModal
                type={showLegal}
                onClose={() => setShowLegal(null)}
              />
            )}
          </AnimatePresence>
        </>
      )}
    </AnimatePresence>
  );
}
