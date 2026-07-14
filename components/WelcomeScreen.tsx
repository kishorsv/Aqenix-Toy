/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import React from 'react';
import { 
  X, 
  Sparkles,
  Hammer,
  Wind,
  MousePointerClick,
  Undo2,
  Trash2,
  Camera
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface WelcomeScreenProps {
  visible: boolean;
  onClose?: () => void;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ visible, onClose }) => {
  return (
    <AnimatePresence>
      {visible && (
        <div className="absolute inset-0 flex items-center justify-center z-50 p-4 pointer-events-none select-none font-sans">
          {/* Main Card Modal */}
          <motion.div 
            initial={{ opacity: 0, scale: 0.95, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
            className="w-full max-w-md bg-white/95 backdrop-blur-xl border-2 border-slate-200/80 rounded-[32px] shadow-[0_25px_60px_-15px_rgba(0,0,0,0.15)] flex flex-col pointer-events-auto overflow-hidden relative"
          >
            {/* Elegant Header Background Design */}
            <div className="absolute top-0 left-0 right-0 h-40 bg-gradient-to-b from-indigo-50/60 via-indigo-50/10 to-transparent pointer-events-none" />

            {/* Header Area */}
            <div className="px-6 pt-6 pb-4 flex items-start justify-between relative z-10 shrink-0 border-b border-slate-100/60">
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-[0.25em] text-indigo-500 mb-1">Interactive Sandbox</span>
                <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                  Aqenix Toy
                </h1>
                <p className="text-[11px] text-slate-500 font-bold mt-1">
                  Creative 3D Voxel Art & Atmospheric Physics Sandbox
                </p>
              </div>

              {onClose && (
                <button 
                  onClick={onClose}
                  className="p-2 rounded-full hover:bg-slate-100 border border-slate-200/50 text-slate-400 hover:text-slate-600 transition-all cursor-pointer shadow-sm active:scale-90"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Body Area - Helpful Controls List */}
            <div className="px-6 py-5 space-y-4">
              <p className="text-xs text-slate-600 font-bold leading-relaxed">
                Welcome to <strong className="text-indigo-600">Aqenix Toy</strong>! Use the tools below to paint, shape, and sculpt gorgeous structures, or trigger simulation physics to watch your creations interact.
              </p>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/50 border border-slate-200/40">
                  <div className="flex items-center gap-2.5">
                    <MousePointerClick className="w-4 h-4 text-slate-400" />
                    <span className="text-xs font-bold text-slate-700">Orbit Camera</span>
                  </div>
                  <span className="text-[10px] font-black font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200/40 shadow-sm">
                    LEFT CLICK + DRAG
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/50 border border-slate-200/40">
                  <div className="flex items-center gap-2.5">
                    <Undo2 className="w-4 h-4 text-slate-400" />
                    <span className="text-xs font-bold text-slate-700">Undo Action</span>
                  </div>
                  <span className="text-[10px] font-black font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200/40 shadow-sm">
                    Z KEY
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/50 border border-slate-200/40">
                  <div className="flex items-center gap-2.5">
                    <Hammer className="w-4 h-4 text-slate-400" />
                    <span className="text-xs font-bold text-slate-700">Explode / Physics</span>
                  </div>
                  <span className="text-[10px] font-black font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200/40 shadow-sm">
                    E / G KEYS
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/50 border border-slate-200/40">
                  <div className="flex items-center gap-2.5">
                    <Wind className="w-4 h-4 text-slate-400" />
                    <span className="text-xs font-bold text-slate-700">Toggle Atmospheric Wind</span>
                  </div>
                  <span className="text-[10px] font-black font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200/40 shadow-sm">
                    W KEY
                  </span>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/50 border border-slate-200/40">
                  <div className="flex items-center gap-2.5">
                    <Trash2 className="w-4 h-4 text-slate-400" />
                    <span className="text-xs font-bold text-slate-700">Reset Scene</span>
                  </div>
                  <span className="text-[10px] font-black font-mono text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200/40 shadow-sm">
                    C KEY
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Dismiss Area */}
            <div className="p-6 bg-slate-50/80 border-t border-slate-100 flex flex-col gap-3 shrink-0 relative z-10">
              {onClose && (
                <button
                  onClick={onClose}
                  className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm rounded-2xl transition-all duration-150 border-b-[4px] border-indigo-800 hover:border-indigo-900 active:border-b-0 active:translate-y-[4px] shadow-lg shadow-indigo-200 flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  <span>ENTER AQENIX TOY</span>
                  <span>🚀</span>
                </button>
              )}
              
              <div className="text-center text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">
                Tip: Press <strong className="text-slate-500 bg-white px-1 py-0.5 rounded border border-slate-200/40 font-mono text-[9px]">Space</strong> to toggle camera auto-rotation
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
