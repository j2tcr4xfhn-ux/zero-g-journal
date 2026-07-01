"use client";

import {
  useState,
  useRef,
  useCallback,
  useEffect,
} from "react";
import {
  motion,
  AnimatePresence,
} from "framer-motion";
import {
  LogOut,
  Mic,
  Send,
  History,
  Sparkles,
  TrendingUp,
  Settings,
  Clock,
} from "lucide-react";
import Starfield from "@/components/Starfield";
import MicButton from "@/components/MicButton";
import SubmitButton from "@/components/SubmitButton";
import ResultCard from "@/components/ResultCard";
import MoodChart from "@/components/MoodChart";
import HistoryPanel from "@/components/HistoryPanel";
import SettingsPanel from "@/components/SettingsPanel";
import OnboardingOverlay from "@/components/OnboardingOverlay";
import { logout } from "./login/actions";

export default function Home() {
  const [text, setText] = useState("");
  const [isRecording, setIsRecording] =
    useState(false);
  const [isLoading, setIsLoading] =
    useState(false);
  const [advice, setAdvice] = useState(null);
  const [pullback, setPullback] = useState(null);
  const [error, setError] = useState(null);
  const [latestEntry, setLatestEntry] =
    useState(null);
  const [aiQuestion, setAiQuestion] = useState(
    "思考モジュール起動中..."
  );
  const [moodHistory, setMoodHistory] = useState(
    []
  );
  const [isHistoryOpen, setIsHistoryOpen] =
    useState(false);
  const [isSettingsOpen, setIsSettingsOpen] =
    useState(false);

  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const textareaRef = useRef(null);

  // ── Fetch Initial Data ──────────────────────────────────
  const fetchInitialData =
    useCallback(async () => {
      try {
        const response =
          await fetch("/api/entry");
        if (!response.ok)
          throw new Error(
            `サーバーエラー (${response.status})`
          );
        const data = await response.json();

        if (data) {
          if (data.content)
            setLatestEntry(data.content);
          if (data.question)
            setAiQuestion(data.question);
          if (data.moodHistory)
            setMoodHistory(data.moodHistory);
        }
      } catch (err) {
        console.error(
          "初期データの取得に失敗:",
          err
        );
        setAiQuestion(
          "AIとの接続に問題が発生しました。リロードしてください。"
        );
      }
    }, []);

  useEffect(() => {
    // 初回マウント時の外部データ取得。setStateは取得完了後に行うため許容。
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchInitialData();
  }, [fetchInitialData]);

  // ── High-Precision Audio Pipeline (MediaRecorder) ────────
  const startRecording = async () => {
    try {
      const stream =
        await navigator.mediaDevices.getUserMedia(
          { audio: true }
        );
      const mediaRecorder = new MediaRecorder(
        stream
      );
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(
          audioChunksRef.current,
          {
            type:
              mediaRecorder.mimeType ||
              "audio/webm",
          }
        );
        const formData = new FormData();
        formData.append(
          "audio",
          audioBlob,
          "record.webm"
        );
        await postEntry(formData);
        stream
          .getTracks()
          .forEach((track) => track.stop());
      };

      mediaRecorder.start(1000); // 1秒ごとにチャンクを生成
      setIsRecording(true);
      setError(null);
    } catch (err) {
      setError(
        "マイクへのアクセスが拒否されました。設定を確認してください。"
      );
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  };

  // ── Unified Submit (Text or Audio) ──────────────────────
  const postEntry = async (formData) => {
    setIsLoading(true);
    setError(null);
    setAdvice(null);
    setPullback(null);

    try {
      const response = await fetch("/api/entry", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        let message = `サーバーエラー (${response.status})`;
        try {
          const errData = await response.json();
          if (errData?.error)
            message = errData.error;
        } catch {}
        throw new Error(message);
      }

      const data = await response.json();
      if (data) {
        if (data.advice) setAdvice(data.advice);
        if (data.pullback)
          setPullback(data.pullback);
        if (data.question)
          setAiQuestion(data.question);
        setText("");
        fetchInitialData();
      }
    } catch (err) {
      setError(
        err.message || "通信に失敗しました。"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!text.trim()) return;
    const formData = new FormData();
    formData.append("text", text.trim());
    await postEntry(formData);
  };

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-start overflow-hidden bg-[#050505]">
      <Starfield />

      <main className="relative z-10 w-full max-w-lg mx-auto px-4 py-12 flex flex-col gap-6">
        {/* Header Section */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center relative pt-4 flex flex-col items-center"
        >
          <div className="w-full flex justify-between items-center mb-10 px-2">
            <button
              onClick={() =>
                setIsSettingsOpen(true)
              }
              className="flex items-center gap-2 text-[10px] text-white/40 hover:text-purple-400 transition-all uppercase tracking-[0.2em] border border-white/5 rounded-full pl-3 pr-4 py-2 bg-white/5 backdrop-blur-md group"
            >
              <Settings
                size={12}
                className="group-hover:rotate-[30deg] transition-transform"
              />
              Settings
            </button>

            <div className="flex items-center gap-2">
              <button
                onClick={() =>
                  setIsHistoryOpen(true)
                }
                className="flex items-center gap-2 text-[10px] text-white/40 hover:text-cyan-400 transition-all uppercase tracking-[0.2em] border border-white/5 rounded-full pl-3 pr-4 py-2 bg-white/5 backdrop-blur-md group"
              >
                <Clock
                  size={12}
                  className="group-hover:rotate-[-20deg] transition-transform"
                />
                Archives
              </button>

              <button
                onClick={() => logout()}
                className="flex items-center justify-center p-2 text-white/20 hover:text-red-400 transition-all border border-white/5 rounded-full bg-white/5 backdrop-blur-md group"
                title="System Exit"
              >
                <LogOut
                  size={12}
                  className="group-hover:translate-x-0.5 transition-transform"
                />
              </button>
            </div>
          </div>

          <h1 className="text-5xl font-black tracking-tighter italic leading-none">
            <span className="bg-gradient-to-br from-cyan-400 via-blue-500 to-purple-600 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(34,211,238,0.3)]">
              ZERO-G
            </span>
          </h1>
          <div className="flex items-center gap-3 mt-1">
            <div className="h-[1px] w-8 bg-gradient-to-r from-transparent to-white/10" />
            <p className="text-[9px] text-white/30 tracking-[0.4em] uppercase font-medium">
              Autonomous Protocol
            </p>
            <div className="h-[1px] w-8 bg-gradient-to-l from-transparent to-white/10" />
          </div>
        </motion.header>

        {/* AI Question Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="text-center px-4"
        >
          <div className="inline-flex items-center gap-2 mb-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-[9px] text-cyan-400 uppercase tracking-widest font-bold">
            <Sparkles size={10} />
            Deep Scan Prompt
          </div>
          <p className="text-sm md:text-base font-light text-white/90 leading-relaxed drop-shadow-sm italic">
            “{aiQuestion}”
          </p>
        </motion.div>

        {/* Mood Chart */}
        <MoodChart data={moodHistory} />

        {/* Input Section */}
        <div className="flex flex-col gap-4">
          <div className="relative group">
            <textarea
              id="journal-input"
              ref={textareaRef}
              value={text}
              onChange={(e) =>
                setText(e.target.value)
              }
              placeholder="思考を宇宙にスキャンする..."
              disabled={isLoading}
              className={`
                w-full h-44 p-5 rounded-2xl resize-none
                bg-white/[0.03] backdrop-blur-xl
                text-white text-base leading-relaxed
                border border-white/10
                outline-none
                transition-all duration-500
                focus:bg-white/[0.05] focus:border-cyan-500/30 focus:shadow-[0_0_40px_rgba(34,211,238,0.05)]
                disabled:opacity-30
                placeholder:text-white/20
              `}
            />
            <div className="absolute bottom-4 right-5 flex items-center gap-2 text-[9px] text-white/20 font-mono tracking-tighter">
              <div className="w-1 h-1 rounded-full bg-cyan-500 animate-pulse" />
              BIT_LENGTH: {text.length}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <MicButton
              isRecording={isRecording}
              onClick={toggleRecording}
              disabled={isLoading}
            />
            <SubmitButton
              isLoading={isLoading}
              disabled={
                !text.trim() && !isRecording
              }
              onClick={handleSubmit}
            />
          </div>
        </div>

        {/* Future-Self Pullback */}
        <AnimatePresence mode="wait">
          {pullback && (
            <motion.div
              key="pullback"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              className="relative overflow-hidden rounded-2xl border border-purple-500/30 bg-gradient-to-br from-purple-500/10 via-blue-500/5 to-transparent p-5"
            >
              <div className="flex items-center gap-2 mb-2 text-[9px] uppercase tracking-[0.3em] font-bold text-purple-300">
                <TrendingUp size={11} />
                未来の自分からの一言
              </div>
              <p className="text-sm leading-relaxed text-white/90 font-light whitespace-pre-wrap">
                {pullback}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results & History */}
        <AnimatePresence mode="wait">
          {advice && (
            <motion.div
              initial={{
                opacity: 0,
                scale: 0.95,
              }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <ResultCard advice={advice} />
            </motion.div>
          )}
        </AnimatePresence>

        {error && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center text-[10px] text-red-400 bg-red-500/5 border border-red-500/10 rounded-xl px-4 py-3 font-mono uppercase tracking-wider"
          >
            ERR_SYSTEM: {error}
          </motion.div>
        )}

        {latestEntry && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.6 }}
            className="mt-4 pt-8 border-t border-white/5"
          >
            <div className="flex items-center justify-center gap-2 mb-4 opacity-30">
              <History
                size={10}
                className="text-white"
              />
              <h3 className="text-[9px] text-white uppercase tracking-[0.3em] font-bold">
                Archived Memory
              </h3>
            </div>
            <p className="text-sm italic text-white/40 leading-relaxed whitespace-pre-wrap px-4 text-center font-light">
              “{latestEntry}”
            </p>
          </motion.div>
        )}

        <footer className="text-center mt-8 opacity-20">
          <p className="text-[8px] text-white tracking-[0.5em] font-light">
            ZERO-G PROTOCOL // AUTHENTICATED
          </p>
        </footer>
      </main>

      <HistoryPanel
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
      />

      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />

      <OnboardingOverlay />
    </div>
  );
}
