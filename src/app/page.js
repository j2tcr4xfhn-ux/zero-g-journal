'use client';

import { useState, useRef, useCallback, useEffect } from 'react'
import Starfield from '@/components/Starfield'
import MicButton from '@/components/MicButton'
import SubmitButton from '@/components/SubmitButton'
import ResultCard from '@/components/ResultCard'

export default function Home() {
  const [text, setText] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [advice, setAdvice] = useState(null)
  const [error, setError] = useState(null)
  const [latestEntry, setLatestEntry] = useState(null)
  const [aiQuestion, setAiQuestion] = useState('通信モジュール起動中...')

  const recognitionRef = useRef(null)
  const textareaRef = useRef(null)

  // ── Fetch Initial Data (GET) ────────────────────────────
  const fetchInitialData = useCallback(async () => {
    try {
      const response = await fetch('/api/entry');
      if (!response.ok) throw new Error(\`サーバーエラー (\${response.status})\`);
      const data = await response.json();
      
      if (data) {
        if (data.content) setLatestEntry(data.content);
        if (data.question) setAiQuestion(data.question);
      }
    } catch (err) {
      console.error('初期データの取得に失敗:', err);
      setAiQuestion('AIとの接続に問題が発生しました。リロードしてください。');
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  // ── Speech Recognition ──────────────────────────────────
  const startRecognition = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError('お使いのブラウザは音声認識に対応していません。Chrome をご利用ください。');
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'ja-JP';
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalTranscript = '';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interim = transcript;
        }
      }

      setText((prev) => {
        const base = prev.replace(/\\u200B.*$/, ''); 
        const accumulated = base + finalTranscript;
        if (interim) {
          return accumulated + '\\u200B' + interim;
        }
        return accumulated;
      });
    };

    recognition.onerror = (event) => {
      if (event.error !== 'aborted') {
        setError(\`音声認識エラー: \${event.error}\`);
      }
      setIsRecording(false);
    };

    recognition.onend = () => {
      setText((prev) => prev.replace(/\\u200B.*$/, '') + finalTranscript);
      finalTranscript = '';
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsRecording(true);
    setError(null);
  }, []);

  const stopRecognition = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsRecording(false);
  }, []);

  const toggleRecording = useCallback(() => {
    if (isRecording) {
      stopRecognition();
    } else {
      startRecognition();
    }
  }, [isRecording, startRecognition, stopRecognition]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  // ── Submit ──────────────────────────────────────────────
  const handleSubmit = useCallback(async () => {
    const cleanedText = text.replace(/\\u200B.*$/, '').trim();
    if (!cleanedText) return;

    setIsLoading(true);
    setError(null);
    setAdvice(null);

    if (isRecording) {
      stopRecognition();
    }

    try {
      const response = await fetch('/api/entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: cleanedText }),
      });

      if (!response.ok) {
        throw new Error(\`サーバーエラー (\${response.status})\`);
      }

      const data = await response.json();

      if (data) {
        if (data.advice) setAdvice(data.advice);
        if (data.question) setAiQuestion(data.question);
        
        setText(''); 
        fetchInitialData(); 
      } else {
        throw new Error('予期しないレスポンス形式です');
      }
    } catch (err) {
      setError(err.message || '通信に失敗しました。ネットワーク接続を確認してください。');
    } finally {
      setIsLoading(false);
    }
  }, [text, isRecording, stopRecognition, fetchInitialData]);

  // ── Render ──────────────────────────────────────────────
  const cleanText = text.replace(/\\u200B/g, '');

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-start overflow-hidden">
      <Starfield />

      <main className="relative z-10 w-full max-w-lg mx-auto px-4 py-12 flex flex-col gap-8">
        <header className="animate-float-up text-center">
          <h1 className="text-3xl font-bold tracking-tight">
            <span className="bg-gradient-to-r from-[var(--color-accent)] via-cyan-300 to-blue-400 bg-clip-text text-transparent">
              Zero-G
            </span>
            <span className="text-white/90 ml-2">Journal</span>
          </h1>
          <p className="mt-2 text-xs text-[var(--color-text-sub)] tracking-widest uppercase">
            Capture your thoughts in zero gravity
          </p>
        </header>

        <div className="animate-float-up-delay-1 flex flex-col gap-4">
          <div className="text-center px-2">
            <p className="text-sm md:text-base font-medium text-[var(--color-accent)] tracking-wide leading-relaxed drop-shadow-md">
              {aiQuestion}
            </p>
          </div>

          <div className="relative group">
            <textarea
              id="journal-input"
              ref={textareaRef}
              value={cleanText}
              onChange={(e) => setText(e.target.value)}
              placeholder="思考を言葉に..."
              disabled={isLoading}
              className={\`
                w-full h-40 p-4 rounded-xl resize-none
                bg-[var(--color-space-panel)] backdrop-blur-sm
                text-[var(--color-text-main)] text-sm leading-relaxed
                border border-white/[0.06]
                outline-none
                transition-all duration-300
                focus:border-[var(--color-accent)]/50 focus:shadow-[0_0_20px_rgba(0,210,255,0.08)]
                disabled:opacity-50
                placeholder:text-[var(--color-text-sub)]/50
              \`}
            />
            <span className="absolute bottom-3 right-3 text-[10px] text-[var(--color-text-sub)]/40 font-mono tabular-nums">
              {cleanText.length}
            </span>
          </div>

          <div className="animate-float-up-delay-2 flex items-center gap-3">
            <MicButton
              isRecording={isRecording}
              onClick={toggleRecording}
              disabled={isLoading}
            />
            <SubmitButton
              isLoading={isLoading}
              disabled={!cleanText.trim()}
              onClick={handleSubmit}
            />
          </div>
        </div>

        <div className="animate-float-up-delay-3">
          <ResultCard advice={advice} />
        </div>

        {error && (
          <div
            id="error-message"
            className="animate-fade-in text-center text-xs text-red-400/90 bg-red-500/[0.06] border border-red-500/10 rounded-lg px-4 py-3"
            role="alert"
          >
            {error}
          </div>
        )}

        {latestEntry && (
          <div className="animate-fade-in mt-4 pt-8 border-t border-white/10">
            <h3 className="text-[10px] text-[var(--color-text-sub)] uppercase tracking-widest mb-3 text-center">
              Previous Entry
            </h3>
            <p className="text-sm italic text-[var(--color-text-sub)]/70 leading-relaxed whitespace-pre-wrap px-2">
              {latestEntry}
            </p>
          </div>
        )}

        <footer className="text-center mt-4">
          <p className="text-[10px] text-[var(--color-text-sub)]/30 tracking-wider">
            © {new Date().getFullYear()} Zero-G Journal
          </p>
        </footer>
      </main>
    </div>
  )
}
