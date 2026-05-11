'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send, Bot, User, Sparkles,
  Database, Copy, Check, ChevronRight,
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

//  Animation variants 
const msgVariants = {
  hidden: { opacity: 0, y: 8 },
  show:   { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
};

const sourceVariants = {
  hidden: { opacity: 0, scale: 0.9 },
  show:   (i) => ({ opacity: 1, scale: 1, transition: { delay: i * 0.06, duration: 0.2 } }),
};

//  Suggested question chips 
const SUGGESTIONS = [
  'What immunotherapy trials are currently recruiting?',
  'Compare Phase 2 vs Phase 3 trial outcomes',
  'Which interventions have the highest enrollment?',
  'Summarise eligibility criteria for oncology trials',
];

//  Three-dot typing indicator 
function TypingIndicator() {
  return (
    <div className="flex items-end gap-1 px-1 py-1">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="inline-block h-2 w-2 rounded-full bg-muted-foreground/60"
          style={{ animation: `typing-dot 1.4s ease-in-out ${i * 0.2}s infinite` }}
        />
      ))}
    </div>
  );
}

//  Copy button ─
function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      title="Copy to clipboard"
      className="h-6 w-6 flex items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-green-500" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

//  Main page ─
export default function ResearchPage() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hello! I'm the Bio-Pulse Research Assistant. I have access to your clinical trial database. Ask me anything about trial protocols, eligibility, or current status trends.",
      id: 'welcome',
    }
  ]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const scrollRef = useRef(null);
  const abortRef = useRef(null);

  // Auto-scroll on new content
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSubmit = useCallback(async (e, overrideQuery) => {
    e?.preventDefault();
    const query = overrideQuery ?? input;
    if (!query.trim() || streaming) return;

    const userMsg = { role: 'user', content: query, id: Date.now().toString() };
    const assistantId = (Date.now() + 1).toString();
    const assistantMsg = { role: 'assistant', content: '', id: assistantId, streaming: true, sources: [] };

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
    setStreaming(true);

    try {
      // AbortController so we can cancel mid-stream if needed
      abortRef.current = new AbortController();

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query }),
        signal: abortRef.current.signal,
      });

      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop(); // keep the incomplete last chunk

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;
          const raw = trimmed.slice(6);

          let event;
          try { event = JSON.parse(raw); } catch { continue; }

          if (event.type === 'sources') {
            setMessages((prev) =>
              prev.map((m) => m.id === assistantId ? { ...m, sources: event.sources } : m)
            );
          } else if (event.type === 'token') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + event.content } : m
              )
            );
          } else if (event.type === 'done') {
            setMessages((prev) =>
              prev.map((m) => m.id === assistantId ? { ...m, streaming: false } : m)
            );
          } else if (event.type === 'error') {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: `⚠️ ${event.error}`, streaming: false, isError: true }
                  : m
              )
            );
          }
        }
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? {
                ...m,
                content: "I'm sorry, I encountered an error connecting to the retrieval engine. Please ensure the vector store is populated and the LLM API is running.",
                streaming: false,
                isError: true,
              }
            : m
        )
      );
    } finally {
      setStreaming(false);
    }
  }, [input, streaming]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 sm:py-10 h-[calc(100dvh-80px)] sm:h-[calc(100vh-100px)] flex flex-col">

      {/* Header */}
      <div className="mb-6 sm:mb-8 flex flex-wrap items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <Sparkles className="h-8 w-8 text-primary" />
            AI Research Assistant
          </h1>
          <p className="text-muted-foreground mt-1">
            Query the clinical trial data lake using natural language.
          </p>
        </div>
        <Badge variant="secondary" className="gap-2 px-3 py-1.5 font-medium shadow-sm">
          <Database className="h-3.5 w-3.5" />
          Local Data Indexed
        </Badge>
      </div>

      {/* Chat Container */}
      <Card className="flex-1 flex flex-col overflow-hidden border-border bg-card/50 shadow-xl rounded-3xl">
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 space-y-8 scroll-smooth"
        >
          <AnimatePresence mode="popLayout">
            {messages.map((m) => (
              <motion.div
                key={m.id}
                variants={msgVariants}
                initial="hidden"
                animate="show"
                className={`flex gap-4 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                {/* Avatar */}
                <div className={`h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${
                  m.role === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : m.isError ? 'bg-destructive/10 text-destructive' : 'bg-muted text-foreground'
                }`}>
                  {m.role === 'user' ? <User className="h-5 w-5" /> : <Bot className="h-5 w-5" />}
                </div>

                {/* Bubble */}
                <div className="max-w-[90%] sm:max-w-[80%] space-y-3">
                  <div className={`p-4 rounded-2xl leading-relaxed shadow-sm ring-1 ring-border/50 ${
                    m.role === 'user'
                      ? 'bg-primary/5 text-foreground whitespace-pre-wrap'
                      : 'bg-background'
                  }`}>
                    {/* Show typing indicator when message is empty and streaming */}
                    {m.role === 'assistant' && m.streaming && m.content === '' ? (
                      <TypingIndicator />
                    ) : (
                      <span className="whitespace-pre-wrap">
                        {m.content}
                        {/* Blinking cursor while streaming */}
                        {m.streaming && (
                          <span
                            className="inline-block w-0.5 h-4 ml-0.5 bg-foreground align-text-bottom"
                            style={{ animation: 'blink 1s step-start infinite' }}
                          />
                        )}
                      </span>
                    )}
                  </div>

                  {/* Source citations */}
                  {m.role === 'assistant' && !m.streaming && m.sources && m.sources.length > 0 && (
                    <div className="flex flex-wrap gap-2 items-center">
                      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Cited:</span>
                      {m.sources.map((nctId, i) => (
                        <motion.div key={nctId} custom={i} variants={sourceVariants} initial="hidden" animate="show">
                          <Link
                            href={`/studies/${nctId}`}
                            className="text-xs font-mono bg-muted/50 hover:bg-primary/10 hover:text-primary px-2 py-1 rounded border border-border transition-colors flex items-center gap-1"
                          >
                            {nctId}
                            <ChevronRight className="h-3 w-3 opacity-60" />
                          </Link>
                        </motion.div>
                      ))}
                    </div>
                  )}

                  {/* Copy button for assistant messages */}
                  {m.role === 'assistant' && !m.streaming && m.content && (
                    <div className="flex justify-start">
                      <CopyButton text={m.content} />
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Input Area */}
        <CardContent className="p-4 sm:p-6 pt-0 space-y-3">
          {/* Suggested question chips */}
          {messages.length <= 2 && !streaming && (
            <div className="flex flex-wrap gap-2 pb-1">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => handleSubmit(null, s)}
                  className="text-xs px-3 py-1.5 rounded-full border border-border bg-muted/40 hover:bg-primary/10 hover:border-primary/40 hover:text-primary text-muted-foreground transition-colors truncate max-w-[260px]"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="relative group">
            <div className="absolute inset-0 bg-primary/20 blur-xl opacity-0 group-focus-within:opacity-20 transition-opacity" />
            <div className="relative flex items-center gap-3 bg-background border border-border p-2 pr-2 pl-4 rounded-2xl focus-within:ring-2 ring-primary transition-all shadow-md">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask a research question… (e.g. 'What are the main risks of immunotherapy?')"
                className="border-none shadow-none focus-visible:ring-0 text-base sm:text-lg py-3 sm:py-6"
                disabled={streaming}
              />
              <button
                type="submit"
                disabled={!input.trim() || streaming}
                className="bg-primary text-primary-foreground h-12 w-12 rounded-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          </form>

          <p className="text-center text-xs text-muted-foreground">
            Powered by <span className="font-medium">Ollama</span> + <span className="font-medium">ChromaDB</span> · Responses are generated from indexed clinical trial data
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
