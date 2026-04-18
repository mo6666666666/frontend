import { FormEvent, useEffect, useRef, useState, KeyboardEvent, ChangeEvent } from "react";
import { InterviewStatus } from "./InterviewStatus";

interface SpeechRecognitionEvent extends Event {
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognition;

type SpeechProvider = "browser" | "vosk";

interface MessageInputProps {
  onSend: (content: string) => Promise<void> | void;
  onUploadResume: (event: ChangeEvent<HTMLInputElement>) => void;
  disabled?: boolean;
  currentQuestion?: number;
  totalQuestions?: number;
}

export function MessageInput({
  onSend,
  onUploadResume,
  disabled,
  currentQuestion = 0,
  totalQuestions = 8
}: MessageInputProps) {
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [speechProvider, setSpeechProvider] = useState<SpeechProvider>("browser");
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const voskWsRef = useRef<WebSocket | null>(null);
  const speechBaseRef = useRef("");
  const speechFinalRef = useRef("");
  const shouldRestartRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const forced = (process.env.NEXT_PUBLIC_SPEECH_PROVIDER || "").toLowerCase();
    const anyWindow = window as Window & {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = anyWindow.SpeechRecognition || anyWindow.webkitSpeechRecognition;
    const canUseBrowser = Boolean(Ctor);

    if (forced === "vosk") {
      setSpeechProvider("vosk");
      return;
    }

    if (!canUseBrowser) {
      setSpeechProvider("vosk");
      return;
    }

    setSpeechProvider("browser");
    const instance = new Ctor();
    instance.lang = "zh-CN";
    instance.continuous = false;
    instance.interimResults = true;
    instance.onresult = (event) => {
      const results = event.results as any;
      let finalText = "";
      let interimText = "";
      for (let i = 0; i < results.length; i += 1) {
        const result = results[i];
        const transcript = result?.[0]?.transcript || "";
        if (!transcript) continue;
        if (result.isFinal) {
          finalText += transcript;
        } else {
          interimText += transcript;
        }
      }
      speechFinalRef.current = finalText;
      setText(`${speechBaseRef.current}${finalText}${interimText}`);
    };
    instance.onerror = () => {
      shouldRestartRef.current = false;
      setListening(false);
    };
    instance.onend = () => {
      if (shouldRestartRef.current) {
        try {
          instance.start();
          return;
        } catch {}
      }
      setListening(false);
    };
    recognitionRef.current = instance;
  }, []);

  useEffect(() => {
    return () => {
      try {
        voskWsRef.current?.close();
      } catch {}
      voskWsRef.current = null;
    };
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) {
      return;
    }
    Promise.resolve(onSend(value)).then(() => setText(""));
  };

  const startVosk = () => {
    if (disabled) return;
    if (voskWsRef.current) return;

    const wsBase = process.env.NEXT_PUBLIC_FASTAPI_WS_BASE || "ws://localhost:8080";
    const url = `${wsBase.replace(/\/$/, "")}/startVosk?mode=continuous`;
    const ws = new WebSocket(url);
    voskWsRef.current = ws;
    speechBaseRef.current = text;
    speechFinalRef.current = "";

    ws.onopen = () => {
      setListening(true);
    };

    ws.onmessage = (event) => {
      const message = typeof event.data === "string" ? event.data : "";
      if (!message) return;
      if (message.includes("语音识别已启动") || message.includes("语音识别正在运行中")) {
        return;
      }
      if (message === "stopped") {
        return;
      }
      const separator = speechFinalRef.current ? " " : "";
      speechFinalRef.current = `${speechFinalRef.current}${separator}${message}`.trim();
      setText(`${speechBaseRef.current}${speechFinalRef.current ? " " : ""}${speechFinalRef.current}`.trimStart());
    };

    ws.onerror = () => {
      try {
        ws.close();
      } catch {}
      voskWsRef.current = null;
      setListening(false);
    };

    ws.onclose = () => {
      voskWsRef.current = null;
      setListening(false);
    };
  };

  const stopVosk = () => {
    const ws = voskWsRef.current;
    if (!ws) return;
    try {
      ws.send("stop");
    } catch {}
    try {
      ws.close();
    } catch {}
    voskWsRef.current = null;
    setListening(false);
  };

  const toggleListening = () => {
    if (disabled) {
      return;
    }
    if (listening) {
      if (speechProvider === "vosk") {
        stopVosk();
      } else {
        shouldRestartRef.current = false;
        recognitionRef.current?.stop();
        setListening(false);
        setText(`${speechBaseRef.current}${speechFinalRef.current}`);
      }
      return;
    }
    if (speechProvider === "vosk") {
      startVosk();
    } else {
      speechBaseRef.current = text;
      speechFinalRef.current = "";
      shouldRestartRef.current = true;
      if (recognitionRef.current) {
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;
      }
      recognitionRef.current?.start();
      setListening(true);
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      const value = text.trim();
      if (value) {
        Promise.resolve(onSend(value)).then(() => setText(""));
      }
    }
    // Shift+Enter 允许换行
  };

  const handleUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  return (
    <div className="message-input-new">
      <form className="input-form" onSubmit={submit}>
        <div className="input-area">
          <textarea
            className="input-textarea"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入你的回答... (Shift+Enter换行，Enter发送)"
            disabled={disabled}
            rows={3}
          />
          <button
            className="send-button"
            type="submit"
            disabled={disabled || !text.trim()}
            title="发送消息"
          >
            ➤
          </button>
        </div>
      </form>

      <div className="input-toolbar">
        <div className="toolbar-row">
          <button
            type="button"
            onClick={toggleListening}
            className={`toolbar-btn ${listening ? "active" : ""}`}
            disabled={disabled}
            title={
              listening
                ? "停止录音"
                : speechProvider === "vosk"
                ? "语音输入（后端识别）"
                : "语音输入（浏览器识别）"
            }
          >
            <span className="btn-icon">{listening ? "■" : "🔊"}</span>
            <span className="btn-text">{listening ? "停止录音" : "语音输入"}</span>
          </button>
          <button
            type="button"
            onClick={handleUploadClick}
            className="toolbar-btn"
            disabled={disabled}
            title="上传简历/作品"
          >
            <span className="btn-icon">📎</span>
            <span className="btn-text">上传简历/作品</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            onChange={onUploadResume}
            accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png"
            style={{ display: "none" }}
            disabled={disabled}
          />
        </div>
        <div className="toolbar-row">
          <InterviewStatus
            currentQuestion={currentQuestion}
            totalQuestions={totalQuestions}
          />
        </div>
      </div>
    </div>
  );
}
