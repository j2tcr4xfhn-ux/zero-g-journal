"use client";

import {
  motion,
  AnimatePresence,
} from "framer-motion";
import {
  X,
  Clock,
  Calendar,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { useState, useEffect } from "react";

export default function HistoryPanel({
  isOpen,
  onClose,
}) {
  const [entries, setEntries] = useState([]);
  const [isLoading, setIsLoading] =
    useState(false);
  const [selectedEntry, setSelectedEntry] =
    useState(null);

  useEffect(() => {
    if (isOpen) {
      fetchEntries();
    }
  }, [isOpen]);

  const fetchEntries = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(
        "/api/entry?all=true"
      );
      const data = await response.json();
      if (data.entries) {
        setEntries(data.entries);
      }
    } catch (error) {
      console.error(
        "Failed to fetch entries:",
        error
      );
    } finally {
      setIsLoading(false);
    }
  };

  const getSentimentColor = (score) => {
    if (score > 0.3) return "bg-cyan-400";
    if (score < -0.3) return "bg-purple-500";
    return "bg-blue-400/50";
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]"
          />

          {/* Panel */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{
              type: "spring",
              damping: 25,
              stiffness: 200,
            }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-[#080808]/90 backdrop-blur-2xl border-l border-white/10 z-[70] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400">
                  <Clock size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white tracking-tight">
                    Archive
                  </h2>
                  <p className="text-[10px] text-white/40 uppercase tracking-[0.2em]">
                    Memory Chronology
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

            {/* List Area */}
            <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              {isLoading ? (
                <div className="h-full flex items-center justify-center">
                  <div className="w-8 h-8 border-2 border-cyan-500/20 border-t-cyan-500 rounded-full animate-spin" />
                </div>
              ) : entries.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-30 gap-4">
                  <Sparkles size={40} />
                  <p className="text-sm tracking-widest uppercase">
                    No Memories Found
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {entries.map((entry) => (
                    <motion.div
                      key={entry.id}
                      layoutId={entry.id}
                      onClick={() =>
                        setSelectedEntry(entry)
                      }
                      className="group p-4 rounded-xl bg-white/[0.03] border border-white/5 hover:border-cyan-500/30 hover:bg-white/[0.05] transition-all cursor-pointer relative overflow-hidden"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <div
                              className={`w-1.5 h-1.5 rounded-full ${getSentimentColor(entry.sentiment_score)} shadow-[0_0_8px_rgba(34,211,238,0.5)]`}
                            />
                            <span className="text-[10px] text-white/40 font-mono">
                              {new Date(
                                entry.created_at
                              ).toLocaleDateString(
                                "ja-JP",
                                {
                                  year: "numeric",
                                  month:
                                    "2-digit",
                                  day: "2-digit",
                                  hour: "2-digit",
                                  minute:
                                    "2-digit",
                                }
                              )}
                            </span>
                          </div>
                          <h3 className="text-sm font-medium text-white/90 group-hover:text-cyan-300 transition-colors">
                            {entry.summary ||
                              "思考の断片"}
                          </h3>
                        </div>
                        <ChevronRight
                          size={16}
                          className="text-white/20 group-hover:text-cyan-400 transition-all mt-1"
                        />
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>

          {/* Detail Overlay */}
          <AnimatePresence>
            {selectedEntry && (
              <motion.div
                initial={{
                  opacity: 0,
                  scale: 0.9,
                }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                className="fixed inset-0 z-[80] flex items-center justify-center p-6"
              >
                <div
                  className="absolute inset-0 bg-black/80 backdrop-blur-md"
                  onClick={() =>
                    setSelectedEntry(null)
                  }
                />
                <motion.div className="relative w-full max-w-lg bg-[#0c0c0c] border border-white/10 rounded-3xl p-8 shadow-2xl max-h-[80vh] overflow-y-auto">
                  <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-3">
                      <Calendar
                        size={18}
                        className="text-cyan-400"
                      />
                      <span className="text-xs text-white/50 tracking-widest font-mono">
                        {new Date(
                          selectedEntry.created_at
                        ).toLocaleString("ja-JP")}
                      </span>
                    </div>
                    <button
                      onClick={() =>
                        setSelectedEntry(null)
                      }
                      className="p-2 hover:bg-white/5 rounded-full text-white/30 hover:text-white"
                    >
                      <X size={20} />
                    </button>
                  </div>

                  <div className="space-y-6">
                    <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5 italic text-white/80 leading-relaxed">
                      "
                      {selectedEntry.cleaned_text}
                      "
                    </div>

                    <div className="flex items-center gap-4 px-2">
                      <div className="flex-1 h-[1px] bg-white/5" />
                      <div className="text-[9px] text-white/20 uppercase tracking-[0.5em]">
                        Memory Analyzed
                      </div>
                      <div className="flex-1 h-[1px] bg-white/5" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                        <p className="text-[8px] text-white/30 uppercase tracking-widest mb-1">
                          Sentiment
                        </p>
                        <p className="text-sm text-cyan-400 font-mono">
                          {(
                            selectedEntry.sentiment_score *
                            100
                          ).toFixed(1)}
                          % Orbit
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                        <p className="text-[8px] text-white/30 uppercase tracking-widest mb-1">
                          Status
                        </p>
                        <p className="text-sm text-white/70 font-mono">
                          ARCHIVED
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </AnimatePresence>
  );
}
