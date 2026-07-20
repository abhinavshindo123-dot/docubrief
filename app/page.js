"use client";

import { useCallback, useRef, useState } from "react";
import { extractPdfText } from "./lib/extractPdfText";

const MAX_CHARS = 30000;

export default function Home() {
  const [text, setText] = useState("");
  const [style, setStyle] = useState("bullets"); // "bullets" | "paragraph"
  const [summary, setSummary] = useState("");
  const [status, setStatus] = useState("idle"); // idle | reading | loading | streaming | done | error
  const [errorMsg, setErrorMsg] = useState("");
  const [fileName, setFileName] = useState("");
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef(null);
  const abortRef = useRef(null);

  const isBusy = status === "reading" || status === "loading" || status === "streaming";

  const resetOutput = () => {
    setSummary("");
    setErrorMsg("");
    setCopied(false);
  };

  const handleFileChange = useCallback(async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    resetOutput();
    setFileName(file.name);
    setStatus("reading");

    try {
      const lowerName = file.name.toLowerCase();
      let extracted = "";

      if (lowerName.endsWith(".pdf") || file.type === "application/pdf") {
        extracted = await extractPdfText(file);
        if (!extracted) {
          throw new Error(
            "Couldn't find readable text in that PDF — it may be a scanned image. Try pasting the text instead."
          );
        }
      } else if (lowerName.endsWith(".txt") || file.type === "text/plain") {
        extracted = await file.text();
      } else {
        throw new Error("Please upload a .txt or .pdf file.");
      }

      setText(extracted.slice(0, MAX_CHARS));
      setStatus("idle");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err?.message || "Couldn't read that file. Try pasting the text instead.");
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }, []);

  const handleSummarize = useCallback(async () => {
    if (!text.trim() || isBusy) return;

    resetOutput();
    setStatus("loading");

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, style }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Request failed (${res.status}).`);
      }

      setStatus("streaming");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setSummary((prev) => prev + chunk);
      }

      setStatus("done");
    } catch (err) {
      if (err.name === "AbortError") return;
      setStatus("error");
      setErrorMsg(err?.message || "Something went wrong. Please try again.");
    }
  }, [text, style, isBusy]);

  const handleClear = () => {
    setText("");
    setFileName("");
    resetOutput();
    setStatus("idle");
  };

  const handleCopy = async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable — silently ignore.
    }
  };

  const handleDownload = () => {
    if (!summary) return;
    const blob = new Blob([summary], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "docubrief-summary.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="min-h-screen bg-paper">
      <div className="mx-auto flex max-w-6xl flex-col px-6 py-12 sm:px-10 lg:py-16">
        <Header />

        <section className="mt-10 grid grid-cols-1 gap-6 lg:mt-14 lg:grid-cols-2 lg:gap-8">
          <InputPanel
            text={text}
            setText={setText}
            style={style}
            setStyle={setStyle}
            fileName={fileName}
            status={status}
            isBusy={isBusy}
            fileInputRef={fileInputRef}
            onFileChange={handleFileChange}
            onSummarize={handleSummarize}
            onClear={handleClear}
          />

          <OutputPanel
            summary={summary}
            status={status}
            errorMsg={errorMsg}
            copied={copied}
            onCopy={handleCopy}
            onDownload={handleDownload}
          />
        </section>

        <Footer />
      </div>
    </main>
  );
}

function Header() {
  return (
    <header className="flex flex-col gap-3">
      <p className="font-body text-xs font-semibold uppercase tracking-[0.2em] text-ink-faint">
        Vibe Coding Final Project
      </p>
      <h1 className="font-display text-5xl font-semibold leading-tight text-ink sm:text-6xl">
        Docu
        <span className="relative inline-block">
          <span className="absolute inset-x-0 bottom-[0.14em] h-[0.38em] w-0 -rotate-1 animate-sweep rounded-sm bg-highlight/80" />
          <span className="relative">Brief</span>
        </span>
      </h1>
      <p className="max-w-xl font-body text-lg text-ink-soft">
        Paste a document or upload a file. Get the key points back in seconds —
        no skimming required.
      </p>
    </header>
  );
}

function InputPanel({
  text,
  setText,
  style,
  setStyle,
  fileName,
  status,
  isBusy,
  fileInputRef,
  onFileChange,
  onSummarize,
  onClear,
}) {
  const charCount = text.length;

  return (
    <div className="flex flex-col rounded-2xl border border-rule bg-white/60 p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="source-text" className="font-display text-lg font-medium text-ink">
          Your document
        </label>
        {fileName && (
          <span className="truncate rounded-full bg-paper-dim px-3 py-1 font-body text-xs text-ink-soft">
            {fileName}
          </span>
        )}
      </div>

      <textarea
        id="source-text"
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, MAX_CHARS))}
        placeholder="Paste an article, report, or notes here…"
        disabled={status === "reading"}
        className="mt-3 h-64 w-full resize-none rounded-xl border border-rule bg-paper/60 p-4 font-body text-[15px] leading-relaxed text-ink placeholder:text-ink-faint focus:border-ink focus:bg-white focus:outline-none disabled:opacity-60 sm:h-72"
      />

      <div className="mt-2 flex items-center justify-between font-body text-xs text-ink-faint">
        <span>{status === "reading" ? "Reading file…" : `${charCount.toLocaleString()} / ${MAX_CHARS.toLocaleString()} characters`}</span>
        {text && (
          <button
            type="button"
            onClick={onClear}
            className="font-body text-xs font-medium text-ink-soft underline decoration-rule underline-offset-2 hover:text-ink"
          >
            Clear
          </button>
        )}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isBusy}
          className="inline-flex items-center gap-2 rounded-full border border-ink/20 bg-white px-4 py-2 font-body text-sm font-medium text-ink transition hover:border-ink/40 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <UploadIcon />
          Upload .txt or .pdf
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".txt,.pdf,text/plain,application/pdf"
          onChange={onFileChange}
          className="hidden"
        />

        <StyleToggle style={style} setStyle={setStyle} disabled={isBusy} />
      </div>

      <button
        type="button"
        onClick={onSummarize}
        disabled={!text.trim() || isBusy}
        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3 font-body text-sm font-semibold text-paper transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
      >
        {isBusy ? <Spinner /> : <SparkIcon />}
        {status === "loading"
          ? "Thinking…"
          : status === "streaming"
          ? "Summarizing…"
          : "Summarize"}
      </button>
    </div>
  );
}

function StyleToggle({ style, setStyle, disabled }) {
  return (
    <div className="inline-flex items-center rounded-full border border-ink/20 bg-white p-1 font-body text-sm">
      <button
        type="button"
        onClick={() => setStyle("bullets")}
        disabled={disabled}
        className={`rounded-full px-3 py-1.5 font-medium transition ${
          style === "bullets" ? "bg-ink text-paper" : "text-ink-soft hover:text-ink"
        }`}
      >
        Bullets
      </button>
      <button
        type="button"
        onClick={() => setStyle("paragraph")}
        disabled={disabled}
        className={`rounded-full px-3 py-1.5 font-medium transition ${
          style === "paragraph" ? "bg-ink text-paper" : "text-ink-soft hover:text-ink"
        }`}
      >
        Paragraph
      </button>
    </div>
  );
}

function OutputPanel({ summary, status, errorMsg, copied, onCopy, onDownload }) {
  const hasContent = summary.length > 0;
  const isError = status === "error";

  return (
    <div className="flex flex-col rounded-2xl border border-rule bg-white/60 p-5 shadow-sm sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-medium text-ink">Summary</h2>
        {hasContent && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCopy}
              className="rounded-full border border-ink/20 bg-white px-3 py-1.5 font-body text-xs font-medium text-ink-soft hover:text-ink"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
            <button
              type="button"
              onClick={onDownload}
              className="rounded-full border border-ink/20 bg-white px-3 py-1.5 font-body text-xs font-medium text-ink-soft hover:text-ink"
            >
              Download
            </button>
          </div>
        )}
      </div>

      <div className="brief-scroll mt-3 h-64 overflow-y-auto rounded-xl border border-rule bg-paper/60 p-4 sm:h-72">
        {isError ? (
          <p className="font-body text-sm text-clay">{errorMsg}</p>
        ) : hasContent ? (
          <p className="whitespace-pre-wrap font-body text-[15px] leading-relaxed text-ink">
            {summary}
            {status === "streaming" && (
              <span className="ml-0.5 inline-block h-4 w-2 animate-blink bg-ink align-middle" />
            )}
          </p>
        ) : (
          <EmptyState status={status} />
        )}
      </div>
    </div>
  );
}

function EmptyState({ status }) {
  if (status === "loading") {
    return (
      <p className="font-body text-sm text-ink-faint">Reading through your document…</p>
    );
  }
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
      <div className="text-2xl">📄</div>
      <p className="font-body text-sm text-ink-faint">
        Your summary will appear here — highlighted, not hidden.
      </p>
    </div>
  );
}

function Footer() {
  return (
    <footer className="mt-14 flex flex-col gap-1 border-t border-rule pt-6 font-body text-xs text-ink-faint sm:flex-row sm:items-center sm:justify-between">
      <span>Built with Next.js · Powered by Google Gemini</span>
      <span>Deployed on Vercel</span>
    </footer>
  );
}

function UploadIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 16V4m0 0L7 9m5-5l5 5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 16v3a2 2 0 002 2h12a2 2 0 002-2v-3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l1.8 5.6L19 9l-5.2 1.4L12 16l-1.8-5.6L5 9l5.2-1.4L12 2z" />
    </svg>
  );
}

function Spinner() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" className="animate-spin" fill="none">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" strokeOpacity="0.25" />
      <path d="M21 12a9 9 0 00-9-9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
