"use client";

import {
  motion,
  AnimatePresence,
} from "framer-motion";
import {
  Sparkles,
  Mic,
  History,
  TrendingUp,
  ChevronRight,
  Zap,
} from "lucide-react";
import { useState, useEffect } from "react";

export default function OnboardingOverlay() {
  const [step, setStep] = useState(0);
  const [isVisible, setIsVisible] =
    useState(false);

  useEffect(() => {
    const hasSeen = localStorage.getItem(
      "zero-g-onboarding-seen"
    );
    if (!hasSeen) {
      setIsVisible(true);
    }
  }, []);

  const finishOnboarding = () => {
    localStorage.setItem(
      "zero-g-onboarding-seen",
      "true"
    );
    setIsVisible(false);
  };

  const steps = [
    {
      title: "ZERO-G PROTOCOL",
      description:
        "思考を宇宙へとスキャンし、あなたの記憶を一生の資産に変える、次世代型自己解析システムへようこそ。",
      icon: (
        <Zap
          size={32}
          className="text-cyan-400"
        />
      ),
      color: "from-cyan-500/20 to-blue-500/20",
    },
    {
      title: "AI Voice Scan",
      description:
        "MediaRecorder APIとGemini 1.5 Flashを連携。あなたの呟きから不要な音を除去し、純粋な思考だけを抽出します。",
      icon: (
        <Mic
          size={32}
          className="text-purple-400"
        />
      ),
      color: "from-purple-500/20 to-pink-500/20",
    },
    {
      title: "Mental Orbit",
      description:
        "日々の感情の起伏をチャートで可視化。AIがあなたの心の軌道を分析し、客観的なフィードバックを届けます。",
      icon: (
        <TrendingUp
          size={32}
          className="text-green-400"
        />
      ),
      color:
        "from-green-500/20 to-emerald-500/20",
    },
  ];

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-[#050505] p-6 overflow-hidden"
      >
        {/* Animated Background */}
        <div className="absolute inset-0 opacity-30">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-cyan-500/20 blur-[120px] animate-pulse" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-500/20 blur-[120px] animate-pulse delay-700" />
        </div>

        <motion.div
          key={step}
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -20, opacity: 0 }}
          className="relative w-full max-w-sm flex flex-col items-center text-center"
        >
          <div
            className={`mb-8 p-6 rounded-3xl bg-gradient-to-br ${steps[step].color} border border-white/10 shadow-2xl`}
          >
            {steps[step].icon}
          </div>

          <h2 className="text-2xl font-black italic tracking-tighter text-white mb-4">
            {steps[step].title}
          </h2>

          <p className="text-sm text-white/60 leading-relaxed font-light mb-12 h-20">
            {steps[step].description}
          </p>

          <div className="flex gap-2 mb-8">
            {steps.map((_, i) => (
              <div
                key={i}
                className={`h-1 transition-all duration-500 rounded-full ${i === step ? "w-8 bg-cyan-400" : "w-2 bg-white/10"}`}
              />
            ))}
          </div>

          <button
            onClick={() =>
              step < steps.length - 1
                ? setStep(step + 1)
                : finishOnboarding()
            }
            className="w-full flex items-center justify-center gap-2 py-4 rounded-2xl bg-white text-black font-bold text-sm hover:bg-cyan-400 transition-all active:scale-95"
          >
            {step < steps.length - 1
              ? "Next Protocol"
              : "Launch System"}
            <ChevronRight size={18} />
          </button>
        </motion.div>

        <div className="absolute bottom-10 left-0 right-0 text-center">
          <p className="text-[8px] text-white/10 tracking-[1em] uppercase">
            Initial Boot Sequence
          </p>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
