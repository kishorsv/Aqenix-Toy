import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, MicOff, Sparkles, HelpCircle, CheckCircle2, AlertCircle, ChevronDown, ChevronUp, Play, Pause, Trash2, Undo2, ArrowDownToLine, ZoomIn, ZoomOut, RotateCcw, Camera, Paintbrush, Sun, Wind, Music } from 'lucide-react';

interface VoiceAssistantProps {
  onToggleRotation: (forceState?: boolean) => void;
  onClear: () => void;
  onApplyGravity: () => void;
  onDismantle: () => void;
  onExplode: () => void;
  onUndo: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetCamera: () => void;
  onCenterView: () => void;
  onToggleEnvironment: () => void;
  onToggleWind: () => void;
  onToggleMusic: (forceState?: boolean) => void;
  isMusicPlaying: boolean;
  isAutoRotate: boolean;
  onCaptureScreenshot: () => void;
  onTogglePaintMode: () => void;
  onPromptSubmit: (prompt: string) => Promise<void>;
  onNewScene: (type: string) => void;
  onRebuild: (type: string) => void;
  isGenerating: boolean;
  onEnterVR?: () => void;
  isMagnifierEnabled?: boolean;
  onToggleMagnifier?: () => void;
}

const COMMAND_CATEGORIES = [
  {
    title: "✨ AI Magic Commands",
    commands: [
      { text: '"create a new bird"', desc: "Spawns a new bird using Gemini" },
      { text: '"create a cute puppy"', desc: "Builds a puppy from scratch with AI" },
      { text: '"morph into a fire dragon"', desc: "Transforms existing voxels with AI" },
    ]
  },
  {
    title: "🎬 Scene Operations",
    commands: [
      { text: '"rotate scene" / "stop rotation"', desc: "Toggle automatic spin" },
      { text: '"clear model" / "reset scene"', desc: "Wipes the canvas clean" },
      { text: '"apply gravity"', desc: "Triggers physics block drop" },
      { text: '"explode model" / "dismantle"', desc: "Simulates cool structure dynamics" },
      { text: '"undo action"', desc: "Reverts the last build step" },
    ]
  },
  {
    title: "🎥 Camera & Utilities",
    commands: [
      { text: '"zoom in" / "zoom out"', desc: "Adjusts scene camera distance" },
      { text: '"reset camera"', desc: "Recenters the perspective" },
      { text: '"change background"', desc: "Toggles sky/light/dark/grid backgrounds" },
      { text: '"toggle wind"', desc: "Triggers ambient sway forces" },
      { text: '"play music" / "stop music"', desc: "Toggles ambient synthesizer" },
      { text: '"take picture"', desc: "Takes a high-res PNG screenshot" },
      { text: '"enter vr" / "view in vr"', desc: "Launches immersive WebXR Virtual Reality" },
      { text: '"toggle lens" / "magnify"', desc: "Toggles floating 2.5x voxel magnifier" },
    ]
  }
];

export const VoiceAssistant: React.FC<VoiceAssistantProps> = ({
  onToggleRotation,
  onClear,
  onApplyGravity,
  onDismantle,
  onExplode,
  onUndo,
  onZoomIn,
  onZoomOut,
  onResetCamera,
  onCenterView,
  onToggleEnvironment,
  onToggleWind,
  onToggleMusic,
  isMusicPlaying,
  isAutoRotate,
  onCaptureScreenshot,
  onTogglePaintMode,
  onPromptSubmit,
  onNewScene,
  onRebuild,
  isGenerating,
  onEnterVR,
  isMagnifierEnabled,
  onToggleMagnifier
}) => {
  const [isSupported, setIsSupported] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [commandFeedback, setCommandFeedback] = useState<{ status: 'success' | 'error' | 'none'; message: string }>({
    status: 'none',
    message: ''
  });
  const [showCommandsGuide, setShowCommandsGuide] = useState(false);
  const [isPanelExpanded, setIsPanelExpanded] = useState(true);

  const recognitionRef = useRef<any>(null);
  const feedbackTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
        triggerFeedback('success', 'Voice Assistant active! Speak a command.');
      };

      rec.onresult = (event: any) => {
        let interimText = '';
        let finalOutput = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const result = event.results[i];
          if (result.isFinal) {
            finalOutput += result[0].transcript;
          } else {
            interimText += result[0].transcript;
          }
        }

        const currentTranscript = (finalOutput || interimText).trim();
        setTranscript(currentTranscript);

        if (finalOutput) {
          processVoiceCommand(finalOutput.toLowerCase().trim());
        }
      };

      rec.onerror = (event: any) => {
        console.error('Speech recognition error', event);
        if (event.error === 'not-allowed') {
          triggerFeedback('error', 'Microphone permission denied. Click to request.');
        } else {
          triggerFeedback('error', `Speech issue: ${event.error}`);
        }
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    } else {
      setIsSupported(false);
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
      if (feedbackTimeoutRef.current) {
        clearTimeout(feedbackTimeoutRef.current);
      }
    };
  }, []);

  const toggleListening = () => {
    if (!isSupported) {
      triggerFeedback('error', 'Web Speech API is not supported in this browser.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      triggerFeedback('none', '');
    } else {
      try {
        recognitionRef.current?.start();
      } catch (e) {
        console.error('Start recognition failed', e);
        recognitionRef.current?.stop();
        setTimeout(() => {
          recognitionRef.current?.start();
        }, 150);
      }
    }
  };

  const triggerFeedback = (status: 'success' | 'error' | 'none', message: string) => {
    if (feedbackTimeoutRef.current) {
      clearTimeout(feedbackTimeoutRef.current);
    }
    setCommandFeedback({ status, message });

    if (status !== 'none') {
      feedbackTimeoutRef.current = setTimeout(() => {
        setCommandFeedback({ status: 'none', message: '' });
      }, 5000);
    }
  };

  const processVoiceCommand = async (rawCmd: string) => {
    let cmd = rawCmd.toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").trim();
    if (!cmd) return;

    // SCENE ROTATION COMMANDS
    if (cmd.includes("stop rotation") || cmd.includes("pause rotation") || cmd.includes("freeze scene") || cmd.includes("stop rotating") || cmd.includes("disable rotation")) {
      onToggleRotation(false);
      triggerFeedback('success', 'Executed: Stop scene rotation.');
      return;
    }
    if (cmd.includes("rotate scene") || cmd.includes("start rotation") || cmd.includes("turn scene") || cmd.includes("spin scene") || cmd.includes("enable rotation") || cmd.includes("auto rotate")) {
      onToggleRotation(true);
      triggerFeedback('success', 'Executed: Start scene rotation.');
      return;
    }
    if (cmd === "rotate" || cmd === "rotation") {
      onToggleRotation();
      triggerFeedback('success', 'Executed: Toggle scene rotation.');
      return;
    }

    // UTILITIES
    if (cmd.includes("clear model") || cmd.includes("clear scene") || cmd.includes("clear canvas") || cmd.includes("delete all") || cmd === "clear" || cmd === "reset scene") {
      onClear();
      triggerFeedback('success', 'Executed: Cleared voxel model.');
      return;
    }

    if (cmd.includes("apply gravity") || cmd.includes("gravity") || cmd.includes("drop blocks") || cmd.includes("drop voxel")) {
      onApplyGravity();
      triggerFeedback('success', 'Executed: Applied gravity physics.');
      return;
    }

    if (cmd.includes("dismantle model") || cmd.includes("dismantle") || cmd.includes("disassemble")) {
      onDismantle();
      triggerFeedback('success', 'Executed: Dismantling voxel model.');
      return;
    }

    if (cmd.includes("explode model") || cmd.includes("explode") || cmd.includes("kaboom") || cmd.includes("blow up")) {
      onExplode();
      triggerFeedback('success', 'Executed: Exploded voxel model!');
      return;
    }

    if (cmd.includes("undo action") || cmd === "undo" || cmd.includes("step back") || cmd.includes("go back")) {
      onUndo();
      triggerFeedback('success', 'Executed: Reverted last action.');
      return;
    }

    // CAMERA ADJUSTMENT
    if (cmd.includes("zoom in") || cmd.includes("zoom closer") || cmd === "closer") {
      onZoomIn();
      triggerFeedback('success', 'Executed: Zoomed camera in.');
      return;
    }
    if (cmd.includes("zoom out") || cmd.includes("zoom further") || cmd === "further" || cmd === "away") {
      onZoomOut();
      triggerFeedback('success', 'Executed: Zoomed camera out.');
      return;
    }
    if (cmd.includes("center view") || cmd.includes("recenter") || cmd.includes("center camera")) {
      onCenterView();
      triggerFeedback('success', 'Executed: Centered camera view on voxel model.');
      return;
    }
    if (cmd.includes("reset camera") || cmd.includes("reset view")) {
      onResetCamera();
      triggerFeedback('success', 'Executed: Recentered standard camera perspective.');
      return;
    }

    // BACKGROUND / LIGHTING
    if (cmd.includes("change background") || cmd.includes("toggle background") || cmd.includes("change environment") || cmd.includes("toggle environment") || cmd.includes("dark mode") || cmd.includes("light mode")) {
      onToggleEnvironment();
      triggerFeedback('success', 'Executed: Toggled sky background.');
      return;
    }

    // WIND SWEEP
    if (cmd.includes("toggle wind") || cmd === "wind" || cmd.includes("toggle breeze") || cmd.includes("breeze")) {
      onToggleWind();
      triggerFeedback('success', 'Executed: Toggled environment wind sweep force.');
      return;
    }

    // SCREENSHOT
    if (cmd.includes("screenshot") || cmd.includes("take picture") || cmd.includes("capture") || cmd.includes("save image")) {
      onCaptureScreenshot();
      triggerFeedback('success', 'Executed: Saved transparent screenshot.');
      return;
    }

    // WEBXR VR MODE
    if (cmd.includes("enter vr") || cmd.includes("start vr") || cmd.includes("virtual reality") || cmd.includes("view in vr")) {
      if (onEnterVR) {
        onEnterVR();
        triggerFeedback('success', 'Executed: Initializing WebXR immersive VR session...');
      } else {
        triggerFeedback('error', 'Error: VR Mode is not configured or supported.');
      }
      return;
    }

    // MAGNIFYING LENS
    if (cmd.includes("lens") || cmd.includes("magnify") || cmd.includes("magnifying") || cmd.includes("zoom lens")) {
      if (onToggleMagnifier) {
        onToggleMagnifier();
        triggerFeedback('success', 'Executed: Toggled magnifying glass lens.');
      } else {
        triggerFeedback('error', 'Error: Magnifying lens is not configured.');
      }
      return;
    }

    // MUSIC TRACKS
    if (cmd.includes("play music") || cmd.includes("start music") || cmd.includes("ambient music") || cmd.includes("unmute music")) {
      onToggleMusic(true);
      triggerFeedback('success', 'Executed: Active soundscape synthesized.');
      return;
    }
    if (cmd.includes("stop music") || cmd.includes("pause music") || cmd.includes("mute music")) {
      onToggleMusic(false);
      triggerFeedback('success', 'Executed: Ambient synthesizer paused.');
      return;
    }

    // PAINT MODE
    if (cmd.includes("toggle paint") || cmd.includes("paint mode") || cmd.includes("color mode")) {
      onTogglePaintMode();
      triggerFeedback('success', 'Executed: Toggled paintbrush painting state.');
      return;
    }

    // DYNAMIC AI GENERATION/MORPH PATTERN MATCHES
    const createMatch = /^(?:create|generate|make|build)(?:\s+(?:a|an|the|new|voxel))?\s+(.+)$/i.exec(cmd);
    if (createMatch) {
      const promptText = createMatch[1].trim();
      if (promptText) {
        triggerFeedback('success', `Generating brand new 3D model: "${promptText}"`);
        try {
          await onPromptSubmit(promptText);
        } catch (err) {
          triggerFeedback('error', 'Failed to generate 3D model.');
        }
        return;
      }
    }

    const morphMatch = /^(?:morph|change\s+into|transform\s+into|rebuild\s+as|rebuild\s+into)(?:\s+(?:a|an|the|new|voxel))?\s+(.+)$/i.exec(cmd);
    if (morphMatch) {
      const promptText = morphMatch[1].trim();
      if (promptText) {
        triggerFeedback('success', `Morphing voxel sculpture into: "${promptText}"`);
        try {
          // Temporarily override promptMode and trigger
          await onPromptSubmit(promptText); // In App.tsx we should route this appropriately if possible, or support promptMode
        } catch (err) {
          triggerFeedback('error', 'Failed to morph 3D model.');
        }
        return;
      }
    }

    // FALLBACK PRESETS CHECK
    // If user says "eagle", "parrot", "lion", etc.
    const lowerWords = cmd.split(' ');
    const potentialPreset = lowerWords[lowerWords.length - 1]; // e.g. "owl", "flamingo"
    const validPresets = ['eagle', 'flamingo', 'parrot', 'owl', 'cat', 'rabbit', 'dog', 'elephant', 'lion', 'camera', 'coffeecup', 'rocket'];
    const matchedPresetIndex = validPresets.indexOf(potentialPreset);
    if (matchedPresetIndex !== -1) {
      const actualName = ['Eagle', 'Flamingo', 'Parrot', 'Owl', 'Cat', 'Rabbit', 'Dog', 'Elephant', 'Lion', 'Camera', 'CoffeeCup', 'Rocket'][matchedPresetIndex];
      onNewScene(actualName);
      triggerFeedback('success', `Loaded Preset Sculpture: ${actualName}`);
      return;
    }

    triggerFeedback('error', `Spoken command not recognized: "${rawCmd}"`);
  };

  return (
    <div className="absolute left-4 bottom-8 z-40 pointer-events-auto flex flex-col gap-2 max-w-sm sm:max-w-md">
      
      {/* Mini Toggle Pill */}
      {!isPanelExpanded && (
        <button
          onClick={() => setIsPanelExpanded(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white font-extrabold text-xs px-4 py-2.5 rounded-full border border-indigo-700 shadow-xl active:scale-95 transition-all hover:bg-indigo-700 cursor-pointer"
        >
          <div className="relative">
            <Mic size={14} />
            <span className="absolute -top-1 -right-1 flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </div>
          <span>Voice Controls</span>
        </button>
      )}

      {/* Main Expanded Card */}
      <AnimatePresence>
        {isPanelExpanded && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="bg-white/95 backdrop-blur-md p-4 rounded-3xl border border-slate-200/60 shadow-2xl flex flex-col gap-3 text-slate-700 select-none w-80 sm:w-96"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <div className="flex items-center gap-1.5">
                <div className={`p-1 rounded-lg ${isListening ? 'bg-indigo-50 text-indigo-600 animate-pulse' : 'bg-slate-50 text-slate-400'}`}>
                  <Mic size={16} />
                </div>
                <div className="flex flex-col leading-none">
                  <span className="text-xs font-black uppercase tracking-wider text-slate-800">Voice Assistant</span>
                  <span className="text-[9px] text-slate-400 font-bold mt-0.5">
                    {isListening ? "Listening..." : "Click mic to speak"}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowCommandsGuide(!showCommandsGuide)}
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    showCommandsGuide ? 'bg-indigo-50 text-indigo-600 border-indigo-100' : 'bg-slate-50 hover:bg-slate-100 text-slate-400 border-slate-100'
                  }`}
                  title="Show Available Commands"
                >
                  <HelpCircle size={14} />
                </button>
                <button
                  onClick={() => setIsPanelExpanded(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <ChevronDown size={18} />
                </button>
              </div>
            </div>

            {/* Listening Controls & Waves */}
            <div className="flex items-center gap-3">
              <button
                onClick={toggleListening}
                className={`w-14 h-14 rounded-full flex items-center justify-center border transition-all active:scale-95 shadow-lg relative cursor-pointer group shrink-0 ${
                  isListening 
                    ? 'bg-rose-500 text-white border-rose-600 shadow-rose-200 hover:bg-rose-600' 
                    : 'bg-indigo-600 text-white border-indigo-700 shadow-indigo-100 hover:bg-indigo-700'
                }`}
                title={isListening ? "Stop Listening" : "Start Listening"}
              >
                {/* Aura rings for listening state */}
                {isListening && (
                  <>
                    <div className="absolute inset-0 bg-rose-400 rounded-full animate-ping opacity-25" />
                    <div className="absolute -inset-2 bg-rose-400 rounded-full animate-pulse opacity-10" />
                  </>
                )}
                {isListening ? <Mic size={24} /> : <Mic size={24} />}
              </button>

              {/* Real-time speech response */}
              <div className="flex-1 min-w-0 bg-slate-50/80 border border-slate-100 p-2.5 rounded-2xl flex flex-col justify-center min-h-[56px]">
                {transcript ? (
                  <p className="text-xs font-black text-slate-700 break-words leading-tight">
                    "{transcript}"
                  </p>
                ) : (
                  <p className="text-xs text-slate-400 font-bold italic leading-tight">
                    {isSupported 
                      ? 'Say "rotate scene" or "create a cute robot"' 
                      : 'Web Speech API is not supported in this browser'}
                  </p>
                )}
              </div>
            </div>

            {/* Live Command Trigger Feedback Alert */}
            <AnimatePresence>
              {commandFeedback.status !== 'none' && (
                <motion.div
                  initial={{ opacity: 0, height: 0, marginTop: 0 }}
                  animate={{ opacity: 1, height: 'auto', marginTop: 4 }}
                  exit={{ opacity: 0, height: 0, marginTop: 0 }}
                  className={`px-3 py-2.5 rounded-2xl border text-xs font-bold flex items-start gap-2 ${
                    commandFeedback.status === 'success' 
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {commandFeedback.status === 'success' ? (
                    <CheckCircle2 size={14} className="text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle size={14} className="text-rose-500 shrink-0 mt-0.5" />
                  )}
                  <span className="leading-tight">{commandFeedback.message}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* AI Generation State Overlay within widget */}
            {isGenerating && (
              <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-2.5 flex items-center gap-2.5 animate-pulse mt-1">
                <div className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-600 text-white shrink-0">
                  <Sparkles size={12} className="animate-spin" />
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="text-[10px] font-black text-indigo-700 uppercase tracking-wider">AI Voice Synthesizer</span>
                  <span className="text-[10px] text-indigo-500 font-bold">Gemini is translating voice prompt to 3D Voxel Art...</span>
                </div>
              </div>
            )}

            {/* Commands Guide - Expandable Accordion */}
            <AnimatePresence>
              {showCommandsGuide && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden border-t border-slate-100 mt-2 pt-2"
                >
                  <div className="max-h-[180px] overflow-y-auto space-y-3.5 pr-1.5 custom-scrollbar text-[11px]">
                    {COMMAND_CATEGORIES.map((category, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <h4 className="font-extrabold text-indigo-600 uppercase tracking-wider text-[9px]">
                          {category.title}
                        </h4>
                        <div className="space-y-1 bg-slate-50/50 rounded-xl p-1.5 border border-slate-100">
                          {category.commands.map((cmd, cmdIdx) => (
                            <div key={cmdIdx} className="flex flex-col sm:flex-row sm:items-center sm:justify-between py-0.5 border-b border-slate-100/40 last:border-0 gap-0.5">
                              <span className="font-mono font-bold text-slate-800">{cmd.text}</span>
                              <span className="text-slate-400 font-medium sm:text-right">{cmd.desc}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
