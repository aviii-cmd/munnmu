import React, { useState, useEffect, useRef } from "react";
import { useVoiceRecording } from "@/hooks/useVoiceRecording";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Mic, Square, Pause, Play } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

interface VoiceRecorderProps {
  sessionId: number;
  onTranscriptComplete: (transcript: string) => void;
  disabled?: boolean;
}

export function VoiceRecorder({ sessionId, onTranscriptComplete, disabled }: VoiceRecorderProps) {
  const [poiInterruption, setPoiInterruption] = useState<string | null>(null);
  const [showPoiModal, setShowPoiModal] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  const transcribeMutation = trpc.voice.transcribeAudio.useMutation();
  const poiMutation = trpc.voice.generatePoiInterruption.useMutation();

  const { state, startRecording, stopRecording, pauseRecording, resumeRecording, setTranscript } =
    useVoiceRecording({
      onAudioData: async (audioBlob) => {
        // Convert blob to base64
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = (reader.result as string).split(",")[1];
          try {
            const result = await transcribeMutation.mutateAsync({
              audioBase64: base64,
              sessionId,
            });
            setTranscript(result.text);
            onTranscriptComplete(result.text);
          } catch (error) {
            toast.error("Failed to transcribe audio");
          }
        };
        reader.readAsDataURL(audioBlob);
      },
      onError: (error) => {
        toast.error(error.message);
      },
    });

  // Simulate POI interruption at random intervals during recording
  useEffect(() => {
    if (!state.isRecording || state.recordingTime < 3) return;

    const poiTriggerChance = 0.15; // 15% chance every second after 3 seconds
    if (Math.random() < poiTriggerChance && state.transcript) {
      triggerPoiInterruption();
    }
  }, [state.recordingTime, state.isRecording]);

  const triggerPoiInterruption = async () => {
    const poiTypes = ["logical_attack", "contradiction", "diplomatic_pressure", "evidence_challenge"] as const;
    const randomPoiType = poiTypes[Math.floor(Math.random() * poiTypes.length)];

    try {
      const result = await poiMutation.mutateAsync({
        sessionId,
        currentTranscript: state.transcript,
        poiType: randomPoiType,
      });

      setPoiInterruption(result.poiContent);
      setShowPoiModal(true);

      // Auto-dismiss after 4 seconds
      setTimeout(() => setShowPoiModal(false), 4000);
    } catch (error) {
      console.error("POI generation failed:", error);
    }
  };

  const handleStartRecording = async () => {
    try {
      await startRecording();
    } catch (error) {
      toast.error("Failed to access microphone. Please check permissions.");
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div className="space-y-4">
      {/* Recording Controls */}
      <div className="flex items-center gap-4 p-4 rounded-lg bg-gradient-to-r from-slate-900 to-slate-800 border border-slate-700">
        {!state.isRecording ? (
          <Button
            onClick={handleStartRecording}
            disabled={disabled || transcribeMutation.isPending}
            className="gap-2 bg-red-600 hover:bg-red-700"
          >
            <Mic className="w-4 h-4" />
            Start Speaking
          </Button>
        ) : (
          <>
            {state.isPaused ? (
              <Button onClick={resumeRecording} variant="outline" className="gap-2">
                <Play className="w-4 h-4" />
                Resume
              </Button>
            ) : (
              <Button onClick={pauseRecording} variant="outline" className="gap-2">
                <Pause className="w-4 h-4" />
                Pause
              </Button>
            )}
            <Button onClick={stopRecording} variant="destructive" className="gap-2">
              <Square className="w-4 h-4" />
              Stop
            </Button>
          </>
        )}

        {/* Recording Time */}
        {state.isRecording && (
          <div className="ml-auto flex items-center gap-3">
            <motion.div
              animate={{ scale: [1, 1.2, 1] }}
              transition={{ duration: 1, repeat: Infinity }}
              className="w-3 h-3 bg-red-500 rounded-full"
            />
            <span className="text-sm font-mono text-slate-300">{formatTime(state.recordingTime)}</span>
          </div>
        )}
      </div>

      {/* Audio Level Visualization */}
      {state.isRecording && (
        <div className="flex items-center gap-1 p-3 bg-slate-900 rounded-lg">
          {Array.from({ length: 20 }).map((_, i) => (
            <motion.div
              key={i}
              className="flex-1 bg-gradient-to-t from-blue-500 to-cyan-400 rounded-sm"
              animate={{
                height: `${Math.max(4, (state.audioLevel / 255) * 40 + Math.random() * 10)}px`,
              }}
              transition={{ duration: 0.1 }}
            />
          ))}
        </div>
      )}

      {/* Live Transcript Display */}
      {state.transcript && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 bg-slate-900 rounded-lg border border-slate-700"
        >
          <p className="text-xs font-semibold text-slate-400 mb-2">LIVE TRANSCRIPT</p>
          <p className="text-slate-100 leading-relaxed">{state.transcript}</p>
        </motion.div>
      )}

      {/* POI Interruption Modal */}
      {showPoiModal && poiInterruption && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: -20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="fixed inset-0 flex items-center justify-center z-50 p-4"
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowPoiModal(false)} />
          <motion.div className="relative bg-gradient-to-br from-amber-900/80 to-orange-900/80 border-2 border-amber-500 rounded-lg p-6 max-w-md shadow-2xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-3 h-3 bg-amber-400 rounded-full animate-pulse" />
              <h3 className="font-bold text-amber-100">POINT OF INFORMATION</h3>
            </div>
            <p className="text-amber-50 leading-relaxed">{poiInterruption}</p>
            <p className="text-xs text-amber-200 mt-4 text-center">Tap to dismiss</p>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
