import { useEffect, useState, useRef, useCallback } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation, useRoute } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { motion, AnimatePresence } from "framer-motion";
import { Send, AlertCircle, BarChart2, StopCircle, Timer, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { Streamdown } from "streamdown";
import { VoiceRecorder } from "@/components/VoiceRecorder";

interface PoiInterruption {
  type: string;
  content: string;
}

const POI_LABELS: Record<string, string> = {
  logical_attack: "Logical Attack",
  contradiction: "Contradiction Exposed",
  diplomatic_pressure: "Diplomatic Pressure",
  evidence_challenge: "Evidence Challenged",
};

export default function DebateChat() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const [, params] = useRoute("/debate/:id");
  const sessionId = params?.id;

  const [userMessage, setUserMessage] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [poi, setPoi] = useState<PoiInterruption | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<(() => void) | null>(null);

  // Speech timer
  const SPEECH_TIME = 90; // seconds
  const [timerActive, setTimerActive] = useState(false);
  const [timeLeft, setTimeLeft] = useState(SPEECH_TIME);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // TTS
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const ttsRef = useRef<SpeechSynthesisUtterance | null>(null);

  const speakText = (text: string) => {
    if (!ttsEnabled || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utt = new SpeechSynthesisUtterance(text);
    utt.rate = 1.05;
    utt.pitch = 1;
    ttsRef.current = utt;
    window.speechSynthesis.speak(utt);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setTimerActive(false);
    setTimeLeft(SPEECH_TIME);
  };

  const startTimer = () => {
    stopTimer();
    setTimeLeft(SPEECH_TIME);
    setTimerActive(true);
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          stopTimer();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/");
    }
  }, [loading, user, navigate]);

  const { data: session, isLoading: sessionLoading } = trpc.debate.getSession.useQuery(
    { sessionId: parseInt(sessionId || "0") },
    { enabled: !!sessionId && !!user }
  );

  const {
    data: messages = [],
    isLoading: messagesLoading,
    refetch: refetchMessages,
  } = trpc.debate.getMessages.useQuery(
    { sessionId: parseInt(sessionId || "0") },
    { enabled: !!sessionId && !!user }
  );

  const sendMessageMutation = trpc.debate.sendMessage.useMutation();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent]);

  const streamAiResponse = useCallback((sid: string) => {
    return new Promise<void>((resolve, reject) => {
      const url = `/api/debate/stream?sessionId=${encodeURIComponent(sid)}&content=respond`;
      const es = new EventSource(url);
      let done = false;

      abortRef.current = () => {
        es.close();
        resolve();
      };

      es.onmessage = (event) => {
        if (event.data === "[DONE]") {
          done = true;
          es.close();
          resolve();
          return;
        }
        if (event.data === "[ERROR]") {
          es.close();
          reject(new Error("Stream error"));
          return;
        }
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.chunk) {
            setStreamingContent((prev) => prev + parsed.chunk);
          }
        } catch {
          // skip malformed lines
        }
      };

      es.onerror = () => {
        if (!done) {
          es.close();
          reject(new Error("EventSource connection failed"));
        }
      };
    });
  }, []);

  const handleSendMessage = async () => {
    if (!userMessage.trim() || !sessionId || isStreaming) return;

    const message = userMessage;
    setUserMessage("");
    setIsStreaming(true);
    setStreamingContent("");
    setPoi(null);
    stopTimer(); // stop timer when message is sent

    try {
      const result = await sendMessageMutation.mutateAsync({
        sessionId: parseInt(sessionId),
        content: message,
      });

      if (result.poiInterruption && result.poiInterruption.content) {
        setPoi({
          type: result.poiInterruption.type,
          content: result.poiInterruption.content,
        });
        setTimeout(() => setPoi(null), 7000);
      }

      try {
        await streamAiResponse(sessionId);
      } catch {
        // streaming failed — non-streaming response already stored
      }

      setStreamingContent("");
      await refetchMessages();
      // Speak the last AI response (the freshly fetched one)
      if (ttsEnabled) {
        // read content from streamingContent captured before clearing
      }
    } catch (error) {
      toast.error("Failed to send message");
      console.error(error);
    } finally {
      setIsStreaming(false);
      setStreamingContent("");
    }
  };

  const handleTranscriptComplete = async (transcript: string) => {
    if (!transcript.trim() || !sessionId || isStreaming) return;
    setIsStreaming(true);
    setStreamingContent("");
    setPoi(null);

    try {
      const result = await sendMessageMutation.mutateAsync({
        sessionId: parseInt(sessionId),
        content: transcript,
      });

      if (result.poiInterruption && result.poiInterruption.content) {
        setPoi({
          type: result.poiInterruption.type,
          content: result.poiInterruption.content,
        });
        setTimeout(() => setPoi(null), 7000);
      }

      try {
        await streamAiResponse(sessionId);
      } catch {
        // fallback
      }

      setStreamingContent("");
      await refetchMessages();
    } catch (error) {
      toast.error("Failed to send voice message");
    } finally {
      setIsStreaming(false);
      setStreamingContent("");
    }
  };

  const handleEndSession = () => {
    navigate(`/analysis/${sessionId}`);
  };

  if (sessionLoading || messagesLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="p-8 text-center">
          <p className="text-foreground/60 mb-4">Session not found</p>
          <Button onClick={() => navigate("/dashboard")}>Back to Dashboard</Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <div className="border-b border-white/10 p-4 bg-background/50 backdrop-blur-sm">
        <div className="container max-w-4xl flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">{session.committee}</h1>
            <p className="text-foreground/60">
              {session.country} vs {session.aiDelegate} • {session.topic}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {/* TTS toggle */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setTtsEnabled((v) => !v); window.speechSynthesis?.cancel(); }}
              title={ttsEnabled ? "Mute AI voice" : "Unmute AI voice"}
              className="h-8 w-8 p-0"
            >
              {ttsEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-foreground/30" />}
            </Button>
            {/* Speech timer */}
            <Button
              variant="ghost"
              size="sm"
              onClick={timerActive ? stopTimer : startTimer}
              title={timerActive ? "Stop timer" : "Start 90s speech timer"}
              className={`gap-1 h-8 px-2 text-xs font-mono ${
                timerActive && timeLeft <= 10 ? "text-red-400" : timerActive ? "text-green-400" : "text-foreground/50"
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              {timerActive ? `${String(Math.floor(timeLeft / 60)).padStart(2, "0")}:${String(timeLeft % 60).padStart(2, "0")}` : "90s"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleEndSession}
              className="gap-2 border-orange-400/50 text-orange-400 hover:bg-orange-500/10"
            >
              <BarChart2 className="h-4 w-4" />
              End &amp; Analyse
            </Button>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="container max-w-4xl space-y-4">
          {messages.length === 0 && !isStreaming ? (
            <div className="flex items-center justify-center h-64">
              <p className="text-foreground/60">No messages yet. Start the debate!</p>
            </div>
          ) : (
            messages.map((msg: any, idx: number) => (
              <motion.div
                key={msg.id ?? idx}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <Card
                  className={`max-w-2xl p-4 ${
                    msg.sender === "user"
                      ? "bg-blue-500/20 border-blue-400/50"
                      : msg.isPoiInterruption
                      ? "bg-orange-500/20 border-orange-400/50"
                      : "bg-purple-500/20 border-purple-400/50"
                  }`}
                >
                  <p className="text-xs text-foreground/50 mb-2">
                    {msg.sender === "user"
                      ? "You"
                      : msg.isPoiInterruption
                      ? `POI — ${POI_LABELS[msg.poiType ?? ""] ?? "Point of Information"}`
                      : session.aiDelegate}
                  </p>
                  <Streamdown>{msg.content}</Streamdown>
                </Card>
              </motion.div>
            ))
          )}

          {/* Live streaming bubble */}
          {isStreaming && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start"
            >
              <Card className="max-w-2xl p-4 bg-purple-500/20 border-purple-400/50">
                <p className="text-xs text-foreground/50 mb-2">{session.aiDelegate}</p>
                {streamingContent ? (
                  <Streamdown>{streamingContent}</Streamdown>
                ) : (
                  <div className="flex gap-2 items-center">
                    <div className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" />
                    <div
                      className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0.1s" }}
                    />
                    <div
                      className="w-2 h-2 bg-purple-400 rounded-full animate-bounce"
                      style={{ animationDelay: "0.2s" }}
                    />
                  </div>
                )}
              </Card>
            </motion.div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* POI Alert — shows real content from server */}
      <AnimatePresence>
        {poi && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="border-t border-orange-400/50 bg-orange-500/10 p-4"
          >
            <div className="container max-w-4xl flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-orange-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold text-orange-400">
                  Point of Information — {POI_LABELS[poi.type] ?? poi.type}
                </p>
                <p className="text-sm text-foreground/80 mt-1">{poi.content}</p>
              </div>
              <button
                onClick={() => setPoi(null)}
                className="text-foreground/40 hover:text-foreground/70 text-xl leading-none"
              >
                ×
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Input */}
      <div className="border-t border-white/10 p-4 bg-background/50 backdrop-blur-sm">
        <div className="container max-w-4xl space-y-3">
          <div className="flex gap-3">
            <input
              type="text"
              value={userMessage}
              onChange={(e) => setUserMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSendMessage()}
              placeholder="Type your speech or argument..."
              className="flex-1 bg-white/5 border border-white/10 rounded-lg px-4 py-2 text-foreground placeholder:text-foreground/40 focus:outline-none focus:border-blue-400/50"
              disabled={isStreaming}
            />
            {isStreaming ? (
              <Button
                onClick={() => abortRef.current?.()}
                variant="outline"
                className="gap-2 border-red-400/50 text-red-400"
              >
                <StopCircle className="h-4 w-4" />
                Stop
              </Button>
            ) : (
              <Button
                onClick={handleSendMessage}
                disabled={!userMessage.trim()}
                className="gap-2"
              >
                <Send className="h-4 w-4" />
                Send
              </Button>
            )}
          </div>
          <VoiceRecorder
            sessionId={parseInt(sessionId || "0")}
            onTranscriptComplete={handleTranscriptComplete}
            disabled={isStreaming}
          />
        </div>
      </div>
    </div>
  );
}
