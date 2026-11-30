import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/hooks/use-toast";

export type VoiceResultCallback = (transcript: string) => Promise<void>;

export function useMeasurementVoice(onResult: VoiceResultCallback) {
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [supported, setSupported] = useState(true);
  const [processing, setProcessing] = useState(false);
  const recRef = useRef<any>(null);

  useEffect(() => {
    const speechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!speechRecognition) setSupported(false);
  }, []);

  const start = useCallback(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const recognition = new SpeechRecognition();
    recognition.lang = navigator.language || "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event: any) => {
      let fullTranscript = "";
      for (let i = 0; i < event.results.length; i++) {
        fullTranscript += `${event.results[i][0].transcript} `;
      }
      setTranscript(fullTranscript.trim());
    };

    recognition.onerror = (event: any) => {
      if (event.error !== "no-speech") {
        toast({ variant: "destructive", title: "Mic error", description: event.error });
      }
      setListening(false);
    };

    recognition.onend = () => setListening(false);

    recRef.current = recognition;
    recognition.start();
    setListening(true);
    setTranscript("");
  }, []);

  const stop = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  const apply = useCallback(async () => {
    if (!transcript || processing) return;

    setProcessing(true);
    try {
      await onResult(transcript);
      setTranscript("");
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Measurement extraction failed",
        description: error instanceof Error ? error.message : "Could not read the voice transcript.",
      });
    } finally {
      setProcessing(false);
    }
  }, [onResult, processing, transcript]);

  const clear = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
    setTranscript("");
  }, []);

  return { listening, transcript, supported, processing, start, stop, apply, clear };
}
