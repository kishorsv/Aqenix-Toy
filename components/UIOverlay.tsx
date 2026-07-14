/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/


import React, { useState, useEffect, useRef } from 'react';
import { AppState, SavedModel, VoxelData } from '../types';
import { Box, Bird, Cat, Rabbit, Users, Code2, Wand2, Hammer, FolderOpen, ChevronUp, FileJson, History, Play, Pause, Info, Wrench, Loader2, Dog, Camera, Coffee, Rocket, Download, ZoomIn, ZoomOut, Sun, Moon, Grid, RotateCcw, Paintbrush, Palette, BarChart3, Clock, Scale, Music, VolumeX, Trash2, ArrowDownToLine, Share2, Image, Search, SlidersHorizontal, Volume2, Sparkles, Activity, Wind, Focus, Glasses, Maximize2, Minimize2, Film, Mouse } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface UIOverlayProps {
  voxelCount: number;
  appState: AppState;
  currentBaseModel: string;
  customBuilds: SavedModel[];
  customRebuilds: SavedModel[];
  isAutoRotate: boolean;
  isInfoVisible: boolean;
  isGenerating: boolean;
  onDismantle: () => void;
  onExplode: () => void;
  onRebuild: (type: string) => void;
  onNewScene: (type: string) => void;
  onSelectCustomBuild: (model: SavedModel) => void;
  onSelectCustomRebuild: (model: SavedModel) => void;
  onPromptCreate: () => void;
  onPromptMorph: () => void;
  onShowJson: () => void;
  onDownloadJson: () => void;
  onImportJson: () => void;
  onToggleRotation: () => void;
  isCinematicMode: boolean;
  onToggleCinematicMode: () => void;
  weatherMode: 'none' | 'rain' | 'snow';
  onSetWeatherMode: (mode: 'none' | 'rain' | 'snow') => void;
  isColorCycleEnabled: boolean;
  onToggleColorCycle: () => void;
  scrollAction: 'zoom' | 'color' | 'disabled';
  onChangeScrollAction: (action: 'zoom' | 'color' | 'disabled') => void;
  mirrorMode: 'none' | 'x' | 'y' | 'xy';
  onChangeMirrorMode: (mode: 'none' | 'x' | 'y' | 'xy') => void;
  randomRotationEnabled: boolean;
  onToggleRandomRotation: () => void;
  emissivePulseEnabled: boolean;
  onToggleEmissivePulse: () => void;
  onToggleInfo: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetCamera: () => void;
  onCenterView: () => void;
  onCaptureScreenshot: () => void;
  onExportHighRes: (width: number, height: number, formatName: string) => void;
  envMode: 'light' | 'dark' | 'grid';
  onToggleEnvironment: () => void;
  surfaceTexture: 'matte' | 'glossy' | 'emissive';
  onSetSurfaceTexture: (texture: 'matte' | 'glossy' | 'emissive') => void;
  isWindEnabled: boolean;
  onToggleWind: () => void;
  ambientIntensity: number;
  lightingMode: 'soft' | 'neutral' | 'dramatic';
  timeOfDay?: number;
  onChangeAmbientIntensity: (intensity: number) => void;
  onChangeLightingMode: (mode: 'soft' | 'neutral' | 'dramatic') => void;
  onChangeTimeOfDay?: (time: number) => void;
  isPaintMode: boolean;
  activeColor: string;
  onTogglePaintMode: () => void;
  onSetActiveColor: (color: string) => void;
  modelStats: {
    colorCounts: Record<string, number>;
    bounds: { width: number; height: number; depth: number };
    totalCount: number;
  } | null;
  isMusicPlaying: boolean;
  onToggleMusic: () => void;
  soundPreset: 'forest' | 'ocean' | 'city';
  onSelectSoundPreset: (preset: 'forest' | 'ocean' | 'city') => void;
  ambientWindIntensity: number;
  onAmbientWindIntensityChange: (val: number) => void;
  ambientWaveIntensity: number;
  onAmbientWaveIntensityChange: (val: number) => void;
  ambientCityNoiseIntensity: number;
  onAmbientCityNoiseIntensityChange: (val: number) => void;
  musicVolume: number;
  onMusicVolumeChange: (vol: number) => void;
  synthWaveform: 'preset' | 'triangle' | 'sine' | 'sawtooth' | 'square';
  onSynthWaveformChange: (waveform: 'preset' | 'triangle' | 'sine' | 'sawtooth' | 'square') => void;
  chordDuration: number;
  onChordDurationChange: (duration: number) => void;
  enableChords: boolean;
  onToggleChords: () => void;
  enableAmbience: boolean;
  onToggleAmbience: () => void;
  enableMelody: boolean;
  onToggleMelody: () => void;
  onApplyGravity: () => void;
  onUndo: () => void;
  onClear: () => void;
  canUndo: boolean;
  hoveredVoxelCoords: { x: number; y: number; z: number } | null;
  currentUser: string | null;
  onLogout: () => void;
  isVRSupported?: boolean;
  onEnterVR?: () => void;
  isMagnifierEnabled?: boolean;
  onToggleMagnifier?: () => void;
}

const LOADING_MESSAGES = [
    "Crafting voxels...",
    "Designing structure...",
    "Calculating physics...",
    "Mixing colors...",
    "Assembling geometry...",
    "Applying polish..."
];

const PRESET_COLORS = [
  '#4A3728', // Dark Brown
  '#654321', // Light Brown
  '#F0F0F0', // White
  '#FFD700', // Gold
  '#111111', // Black
  '#3B2F2F', // Deep Wood
  '#228B22', // Forest Green
  '#FF69B4', // Hot Pink
  '#FF8C00', // Dark Orange
  '#DF2020', // Crimson Red
  '#1E90FF', // Dodger Blue
  '#808080', // Gray
];

export const ALL_BIRD_NAMES = [
  "Sparrow", "Peacock", "Parrot", "Eagle", "Pigeon", "Crow", "Owl", "Kingfisher", "Woodpecker", "Dove",
  "Duck", "Swan", "Hen", "Rooster", "Turkey", "Penguin", "Ostrich", "Flamingo", "Pelican", "Hawk",
  "Falcon", "Kite", "Vulture", "Crane", "Heron", "Cuckoo", "Koel", "Robin", "Nightingale", "Hummingbird",
  "Canary", "Finch", "Magpie", "Blue Jay", "Myna", "Hornbill", "Macaw", "Lovebird", "Cockatoo", "Goose",
  "Quail", "Pheasant", "Albatross", "Seagull", "Toucan", "Puffin", "Lark", "Weaver Bird", "Bulbul", "Sunbird"
].sort();

export const UIOverlay: React.FC<UIOverlayProps> = ({
  voxelCount,
  appState,
  currentBaseModel,
  customBuilds,
  customRebuilds,
  isAutoRotate,
  isInfoVisible,
  isGenerating,
  onDismantle,
  onExplode,
  onRebuild,
  onNewScene,
  onSelectCustomBuild,
  onSelectCustomRebuild,
  onPromptCreate,
  onPromptMorph,
  onShowJson,
  onDownloadJson,
  onImportJson,
  onToggleRotation,
  isCinematicMode,
  onToggleCinematicMode,
  weatherMode,
  onSetWeatherMode,
  isColorCycleEnabled,
  onToggleColorCycle,
  scrollAction,
  onChangeScrollAction,
  mirrorMode,
  onChangeMirrorMode,
  randomRotationEnabled,
  onToggleRandomRotation,
  emissivePulseEnabled,
  onToggleEmissivePulse,
  onToggleInfo,
  onZoomIn,
  onZoomOut,
  onResetCamera,
  onCenterView,
  onCaptureScreenshot,
  onExportHighRes,
  envMode,
  onToggleEnvironment,
  surfaceTexture,
  onSetSurfaceTexture,
  isWindEnabled,
  onToggleWind,
  ambientIntensity,
  lightingMode,
  timeOfDay = 12.0,
  onChangeAmbientIntensity,
  onChangeLightingMode,
  onChangeTimeOfDay,
  isPaintMode,
  activeColor,
  onTogglePaintMode,
  onSetActiveColor,
  modelStats,
  isMusicPlaying,
  onToggleMusic,
  soundPreset,
  onSelectSoundPreset,
  ambientWindIntensity,
  onAmbientWindIntensityChange,
  ambientWaveIntensity,
  onAmbientWaveIntensityChange,
  ambientCityNoiseIntensity,
  onAmbientCityNoiseIntensityChange,
  musicVolume,
  onMusicVolumeChange,
  synthWaveform,
  onSynthWaveformChange,
  chordDuration,
  onChordDurationChange,
  enableChords,
  onToggleChords,
  enableAmbience,
  onToggleAmbience,
  enableMelody,
  onToggleMelody,
  onApplyGravity,
  onUndo,
  onClear,
  canUndo,
  hoveredVoxelCoords,
  currentUser,
  onLogout,
  isVRSupported = false,
  onEnterVR,
  isMagnifierEnabled = false,
  onToggleMagnifier
}) => {
  const isStable = appState === AppState.STABLE;
  const isDismantling = appState === AppState.DISMANTLING || appState === AppState.EXPLODING;
  const isRebuilding = appState === AppState.REBUILDING;
  
  const [loadingMsgIndex, setLoadingMsgIndex] = useState(0);
  const [birdSearch, setBirdSearch] = useState('');
  const [isStatsOpen, setIsStatsOpen] = useState(false);
  const [isLightingOpen, setIsLightingOpen] = useState(false);
  const [isScrollOpen, setIsScrollOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isMusicOptionsOpen, setIsMusicOptionsOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const formatTimeOfDay = (hours: number) => {
    const h = Math.floor(hours);
    const m = Math.floor((hours - h) * 60);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 === 0 ? 12 : h % 12;
    const displayM = m < 10 ? `0${m}` : m;
    
    let label = '☀️ Noon';
    if (hours >= 5 && hours < 11) label = '🌅 Morning';
    else if (hours >= 11 && hours < 15) label = '☀️ Midday';
    else if (hours >= 15 && hours < 17) label = '🌤️ Afternoon';
    else if (hours >= 17 && hours < 20) label = '🌆 Sunset';
    else label = '🌙 Night';

    return { timeStr: `${displayH}:${displayM} ${ampm}`, label };
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`, err);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const [recentColors, setRecentColors] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('voxel_toy_box_recent_colors');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    if (activeColor) {
      setRecentColors((prev) => {
        const lowerColor = activeColor.toLowerCase();
        const filtered = prev.filter(c => c.toLowerCase() !== lowerColor);
        const updated = [activeColor, ...filtered].slice(0, 12);
        localStorage.setItem('voxel_toy_box_recent_colors', JSON.stringify(updated));
        return updated;
      });
    }
  }, [activeColor]);

  const modelColors = modelStats 
    ? Object.entries(modelStats.colorCounts)
        .sort((a, b) => b[1] - a[1])
        .map(([color]) => color)
    : [];

  useEffect(() => {
    if (isGenerating) {
        const interval = setInterval(() => {
            setLoadingMsgIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
        }, 2000);
        return () => clearInterval(interval);
    } else {
        setLoadingMsgIndex(0);
    }
  }, [isGenerating]);
  
  return (
    <div className="absolute top-0 left-0 w-full h-full pointer-events-none select-none">
      
      {/* --- Top Bar (Stats & Tools) --- */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-start">
        
        {/* Global Scene Controls */}
        <div className="pointer-events-auto flex flex-col gap-2">
            {currentUser && (
                <div className="flex items-center gap-2.5 px-3 py-2 bg-white/95 backdrop-blur-md shadow-sm rounded-2xl border border-slate-200/80">
                    <div className="w-6 h-6 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
                        {currentUser.substring(0, 1).toUpperCase()}
                    </div>
                    <div className="flex flex-col leading-none">
                        <span className="text-[8px] uppercase tracking-wider text-indigo-500 font-black">Creator Mode</span>
                        <span className="text-xs font-black text-slate-700">{currentUser}</span>
                    </div>
                </div>
            )}
            <DropdownMenu 
                icon={<FolderOpen size={20} />}
                label="Builds"
                color="indigo"
                width="w-64"
            >
                {/* Search box with keydown and click propagation handlers */}
                <div className="px-2 py-1.5 flex items-center gap-2 bg-slate-50 border border-slate-200/80 rounded-xl mx-1 my-1">
                    <Search size={14} className="text-slate-400 shrink-0" />
                    <input 
                        type="text" 
                        placeholder="Search 50+ birds..." 
                        value={birdSearch}
                        onChange={(e) => setBirdSearch(e.target.value)}
                        className="w-full bg-transparent text-xs font-bold text-slate-700 outline-none placeholder:text-slate-400"
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => {
                            e.stopPropagation();
                        }}
                    />
                    {birdSearch && (
                        <button 
                            onClick={(e) => { e.stopPropagation(); setBirdSearch(''); }}
                            className="text-slate-400 hover:text-slate-600 text-[10px] font-black px-1"
                        >
                            ✕
                        </button>
                    )}
                </div>

                <div className="h-px bg-slate-100 my-1" />

                {/* BIRDS Section header with count */}
                <div className="px-2 py-1 text-[10px] font-black text-indigo-500 uppercase tracking-wider flex items-center justify-between">
                    <span>BIRDS ({ALL_BIRD_NAMES.filter(b => b.toLowerCase().includes(birdSearch.toLowerCase())).length})</span>
                </div>

                {/* Scrollable list of birds */}
                <div className="max-h-[35vh] overflow-y-auto flex flex-col gap-0.5 px-0.5 custom-scrollbar">
                    {ALL_BIRD_NAMES.filter(bird => bird.toLowerCase().includes(birdSearch.toLowerCase())).map((bird) => (
                        <DropdownItem 
                            key={bird} 
                            onClick={() => onNewScene(bird)} 
                            icon={<Bird size={16}/>} 
                            label={bird} 
                        />
                    ))}
                    {ALL_BIRD_NAMES.filter(bird => bird.toLowerCase().includes(birdSearch.toLowerCase())).length === 0 && (
                        <div className="text-center text-[10px] text-slate-400 font-bold py-3">
                            No matching birds found
                        </div>
                    )}
                </div>

                <div className="h-px bg-slate-100 my-1" />
                
                {/* Other Categories (only shown when not searching birds, or search is empty) */}
                {!birdSearch && (
                    <>
                        <div className="px-2 py-1 text-[10px] font-black text-indigo-500 uppercase tracking-wider">ANIMALS</div>
                        <DropdownItem onClick={() => onNewScene('Cat')} icon={<Cat size={16}/>} label="Cat" />
                        <DropdownItem onClick={() => onNewScene('Rabbit')} icon={<Rabbit size={16}/>} label="Rabbit" />
                        <DropdownItem onClick={() => onNewScene('Dog')} icon={<Dog size={16}/>} label="Dog" />
                        <DropdownItem onClick={() => onNewScene('Elephant')} icon={<Dog size={16}/>} label="Elephant" />
                        <DropdownItem onClick={() => onNewScene('Lion')} icon={<Cat size={16}/>} label="Lion" />
                        
                        <div className="h-px bg-slate-100 my-1" />
                        <div className="px-2 py-1 text-[10px] font-black text-indigo-500 uppercase tracking-wider">PRODUCTS</div>
                        <DropdownItem onClick={() => onNewScene('Camera')} icon={<Camera size={16}/>} label="Camera" />
                        <DropdownItem onClick={() => onNewScene('CoffeeCup')} icon={<Coffee size={16}/>} label="Coffee Cup" />
                        <DropdownItem onClick={() => onNewScene('Rocket')} icon={<Rocket size={16}/>} label="Rocket" />
                        
                        <div className="h-px bg-slate-100 my-1" />
                    </>
                )}

                <DropdownItem onClick={onPromptCreate} icon={<Wand2 size={16}/>} label="AI Create Build" highlight />
                <div className="h-px bg-slate-100 my-1" />
                
                {customBuilds.length > 0 && (
                    <>
                        <div className="px-2 py-1 text-xs font-bold text-slate-400 uppercase tracking-wider">YOUR CREATIONS</div>
                        {customBuilds.map((model, idx) => (
                            <DropdownItem 
                                key={`build-${idx}`} 
                                onClick={() => onSelectCustomBuild(model)} 
                                icon={<History size={16}/>} 
                                label={model.name} 
                                truncate
                            />
                        ))}
                        <div className="h-px bg-slate-100 my-1" />
                    </>
                )}

                <DropdownItem onClick={onImportJson} icon={<FileJson size={16}/>} label="Import JSON" />
            </DropdownMenu>

            <div className="flex items-center gap-3 px-4 py-2 bg-white/90 backdrop-blur-sm shadow-sm rounded-xl border border-slate-200 text-slate-500 font-bold w-fit mt-2">
                <div className="bg-blue-100 p-1.5 rounded-lg text-blue-600">
                    <Box size={16} strokeWidth={3} />
                </div>
                <div className="flex flex-col leading-none">
                    <span className="text-[10px] uppercase tracking-wider opacity-60">Voxels</span>
                    <span className="text-lg text-slate-800 font-extrabold font-mono">{voxelCount}</span>
                </div>
            </div>

            {hoveredVoxelCoords && (
                <div className="flex items-center gap-3 px-4 py-2 bg-white/90 backdrop-blur-sm shadow-sm rounded-xl border border-slate-200 text-slate-500 font-bold w-fit mt-2 animate-in slide-in-from-top-1 fade-in duration-200">
                    <div className="bg-emerald-100 p-1.5 rounded-lg text-emerald-600">
                        <Grid size={16} strokeWidth={3} />
                    </div>
                    <div className="flex flex-col leading-none">
                        <span className="text-[10px] uppercase tracking-wider opacity-60">Position</span>
                        <span className="text-xs text-slate-800 font-extrabold font-mono">
                          X:{hoveredVoxelCoords.x} Y:{hoveredVoxelCoords.y} Z:{hoveredVoxelCoords.z}
                        </span>
                    </div>
                </div>
            )}
        </div>

        {/* Utilities */}
        <div className="pointer-events-auto flex gap-2">
            <div className="relative flex items-center">
                {/* Main Play/Pause Button */}
                <button
                    onClick={onToggleMusic}
                    className={`
                        flex items-center justify-center gap-2 rounded-l-xl font-bold text-sm transition-all duration-100
                        border-b-[4px] active:border-b-0 active:translate-y-[4px] p-2.5 border-black/20 shadow-lg cursor-pointer
                        ${isMusicPlaying 
                          ? 'bg-amber-400 text-amber-900 shadow-amber-600 hover:bg-amber-500' 
                          : 'bg-slate-200 text-slate-600 shadow-slate-300 hover:bg-slate-300'}
                    `}
                    title={isMusicPlaying ? "Mute Music" : "Play Music"}
                >
                    {isMusicPlaying ? <Music size={18} className="animate-pulse" /> : <VolumeX size={18} />}
                </button>
                
                {/* Options Toggle Button */}
                <button
                    onClick={() => {
                      setIsMusicOptionsOpen(!isMusicOptionsOpen);
                      setIsStatsOpen(false);
                      setIsLightingOpen(false);
                      setIsExportOpen(false);
                      setIsScrollOpen(false);
                    }}
                    className={`
                        flex items-center justify-center rounded-r-xl font-bold text-xs transition-all duration-100
                        border-b-[4px] active:border-b-0 active:translate-y-[4px] p-2.5 border-black/20 border-l border-slate-300/60 shadow-lg cursor-pointer
                        ${isMusicOptionsOpen 
                          ? 'bg-indigo-500 text-white shadow-indigo-700 hover:bg-indigo-600' 
                          : 'bg-slate-200 text-slate-600 shadow-slate-300 hover:bg-slate-300'}
                    `}
                    title="Ambient Music Options"
                >
                    <SlidersHorizontal size={14} />
                </button>

                {/* Popover */}
                <AnimatePresence>
                  {isMusicOptionsOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 15, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 15, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute bottom-full mb-3 left-0 w-80 bg-white/95 backdrop-blur-md p-4 rounded-3xl border border-slate-200/60 shadow-2xl flex flex-col gap-4 text-slate-700 select-none z-50 pointer-events-auto"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {/* Header */}
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <div className="flex items-center gap-1.5">
                          <Music size={16} className="text-indigo-600" />
                          <span className="text-xs font-black uppercase tracking-wider text-slate-800">Music & Synthesizer</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {isMusicPlaying && (
                            <div className="flex items-center gap-0.5 h-3">
                              <span className="w-0.5 h-full bg-indigo-500 rounded-full animate-bounce origin-bottom" style={{ animationDelay: '0ms' }} />
                              <span className="w-0.5 h-2/3 bg-indigo-500 rounded-full animate-bounce origin-bottom" style={{ animationDelay: '150ms' }} />
                              <span className="w-0.5 h-5/6 bg-indigo-500 rounded-full animate-bounce origin-bottom" style={{ animationDelay: '300ms' }} />
                              <span className="w-0.5 h-1/2 bg-indigo-500 rounded-full animate-bounce origin-bottom" style={{ animationDelay: '450ms' }} />
                            </div>
                          )}
                          <button 
                            onClick={() => setIsMusicOptionsOpen(false)}
                            className="text-[10px] text-slate-400 hover:text-slate-600 font-extrabold cursor-pointer"
                          >
                            ✕
                          </button>
                        </div>
                      </div>

                      {/* Main Play Toggle */}
                      <button
                        onClick={onToggleMusic}
                        className={`w-full py-2.5 rounded-2xl font-black text-xs transition-all active:scale-98 flex items-center justify-center gap-2 cursor-pointer border ${
                          isMusicPlaying 
                            ? 'bg-amber-400 text-amber-900 border-amber-500 shadow-sm shadow-amber-100' 
                            : 'bg-indigo-600 hover:bg-indigo-700 text-white border-indigo-700 shadow-md shadow-indigo-100'
                        }`}
                      >
                        {isMusicPlaying ? <VolumeX size={14} /> : <Music size={14} />}
                        <span>{isMusicPlaying ? "Pause Ambient Soundscape" : "Start Ambient Soundscape"}</span>
                      </button>

                      {/* Volume Slider */}
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Synth Volume</span>
                          <span className="text-[10px] font-black font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-lg">
                            {Math.round(musicVolume * 100)}%
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <VolumeX size={12} className="text-slate-400" />
                          <input
                            type="range"
                            min="0.0"
                            max="1.0"
                            step="0.05"
                            value={musicVolume}
                            onChange={(e) => onMusicVolumeChange(parseFloat(e.target.value))}
                            className="flex-1 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                          />
                          <Volume2 size={14} className="text-slate-600" />
                        </div>
                      </div>

                      {/* Environment Soundscape selector */}
                      <div className="flex flex-col gap-1.5 border-t border-slate-100/80 pt-3">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Soundscape Environment</span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {/* Forest */}
                          <button
                            onClick={() => onSelectSoundPreset('forest')}
                            className={`px-2 py-2 rounded-xl text-xs font-black tracking-tight border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                              soundPreset === 'forest'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-sm shadow-emerald-100'
                                : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                            }`}
                          >
                            <span className="text-sm">🌲</span>
                            <span>Forest</span>
                          </button>

                          {/* Ocean */}
                          <button
                            onClick={() => onSelectSoundPreset('ocean')}
                            className={`px-2.5 py-2 rounded-xl text-xs font-black tracking-tight border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                              soundPreset === 'ocean'
                                ? 'bg-cyan-50 border-cyan-200 text-cyan-700 shadow-sm shadow-cyan-100'
                                : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                            }`}
                          >
                            <span className="text-sm">🌊</span>
                            <span>Ocean</span>
                          </button>

                          {/* City */}
                          <button
                            onClick={() => onSelectSoundPreset('city')}
                            className={`px-2.5 py-2 rounded-xl text-xs font-black tracking-tight border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                              soundPreset === 'city'
                                ? 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-700 shadow-sm shadow-fuchsia-100'
                                : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                            }`}
                          >
                            <span className="text-sm">🌆</span>
                            <span>City</span>
                          </button>
                        </div>

                        {/* Soundscapes Intensities */}
                        <div className="flex flex-col gap-2 mt-2 bg-slate-50/60 p-2 rounded-xl border border-slate-100/50">
                          {soundPreset === 'forest' && (
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold">
                                <span>🌲 Whispering Wind</span>
                                <span className="font-mono text-emerald-600 font-black">{Math.round(ambientWindIntensity * 100)}%</span>
                              </div>
                              <input
                                type="range"
                                min="0.0"
                                max="1.0"
                                step="0.05"
                                value={ambientWindIntensity}
                                onChange={(e) => onAmbientWindIntensityChange(parseFloat(e.target.value))}
                                className="w-full h-1 bg-slate-200/80 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                              />
                            </div>
                          )}
                          {soundPreset === 'ocean' && (
                            <div className="flex flex-col gap-2">
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold">
                                  <span>💨 Sea Breeze / Gale</span>
                                  <span className="font-mono text-cyan-600 font-black">{Math.round(ambientWindIntensity * 100)}%</span>
                                </div>
                                <input
                                  type="range"
                                  min="0.0"
                                  max="1.0"
                                  step="0.05"
                                  value={ambientWindIntensity}
                                  onChange={(e) => onAmbientWindIntensityChange(parseFloat(e.target.value))}
                                  className="w-full h-1 bg-slate-200/80 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                                />
                              </div>
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold">
                                  <span>🌊 Rolling Wave Swell</span>
                                  <span className="font-mono text-cyan-600 font-black">{Math.round(ambientWaveIntensity * 100)}%</span>
                                </div>
                                <input
                                  type="range"
                                  min="0.0"
                                  max="1.0"
                                  step="0.05"
                                  value={ambientWaveIntensity}
                                  onChange={(e) => onAmbientWaveIntensityChange(parseFloat(e.target.value))}
                                  className="w-full h-1 bg-slate-200/80 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                                />
                              </div>
                            </div>
                          )}
                          {soundPreset === 'city' && (
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold">
                                <span>🚗 Cyber Street Noise</span>
                                <span className="font-mono text-fuchsia-600 font-black">{Math.round(ambientCityNoiseIntensity * 100)}%</span>
                              </div>
                              <input
                                type="range"
                                min="0.0"
                                max="1.0"
                                step="0.05"
                                value={ambientCityNoiseIntensity}
                                onChange={(e) => onAmbientCityNoiseIntensityChange(parseFloat(e.target.value))}
                                className="w-full h-1 bg-slate-200/80 rounded-lg appearance-none cursor-pointer accent-fuchsia-500"
                              />
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Waveform Selector */}
                      <div className="flex flex-col gap-1.5 border-t border-slate-100/80 pt-3">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Synthesizer Voice</span>
                        <div className="grid grid-cols-5 gap-1 text-[10px]">
                          {(['preset', 'triangle', 'sine', 'sawtooth', 'square'] as const).map((w) => (
                            <button
                              key={w}
                              onClick={() => onSynthWaveformChange(w)}
                              className={`py-1.5 rounded-lg font-bold border transition-all cursor-pointer text-center capitalize leading-tight ${
                                synthWaveform === w
                                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm'
                                  : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                              }`}
                            >
                              {w === 'preset' ? 'Auto' : w}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Tempo / Chord Duration Slider */}
                      <div className="flex flex-col gap-1.5 border-t border-slate-100/80 pt-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Progression Tempo</span>
                          <span className="text-[9px] font-black font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-lg">
                            {chordDuration}s / chord
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock size={12} className="text-slate-400" />
                          <input
                            type="range"
                            min="4"
                            max="15"
                            step="1"
                            value={chordDuration}
                            onChange={(e) => onChordDurationChange(parseInt(e.target.value))}
                            className="flex-1 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                          />
                        </div>
                      </div>

                      {/* Audio Layers Toggles */}
                      <div className="flex flex-col gap-2 border-t border-slate-100/80 pt-3">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Synthesizer Mix Layers</span>
                        <div className="flex flex-col gap-1.5">
                          {/* Chords Layer */}
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                              <Activity size={10} className="text-indigo-400" /> Ambient Chords (Harmony)
                            </span>
                            <button
                              onClick={onToggleChords}
                              className={`w-8 h-4 rounded-full relative transition-all ${
                                enableChords ? 'bg-indigo-600' : 'bg-slate-200'
                              }`}
                            >
                              <div className={`w-3 h-3 rounded-full bg-white absolute top-0.5 transition-all ${
                                enableChords ? 'right-0.5' : 'left-0.5'
                              }`} />
                            </button>
                          </div>

                          {/* Ambience Layer */}
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                              <Wind size={10} className="text-cyan-400" /> Environment FX (Waves / Hum)
                            </span>
                            <button
                              onClick={onToggleAmbience}
                              className={`w-8 h-4 rounded-full relative transition-all ${
                                enableAmbience ? 'bg-indigo-600' : 'bg-slate-200'
                              }`}
                            >
                              <div className={`w-3 h-3 rounded-full bg-white absolute top-0.5 transition-all ${
                                enableAmbience ? 'right-0.5' : 'left-0.5'
                              }`} />
                            </button>
                          </div>

                          {/* Melody Sparkles Layer */}
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                              <Sparkles size={10} className="text-amber-400 animate-pulse" /> Melodic Sparkles (Chimes)
                            </span>
                            <button
                              onClick={onToggleMelody}
                              className={`w-8 h-4 rounded-full relative transition-all ${
                                enableMelody ? 'bg-indigo-600' : 'bg-slate-200'
                              }`}
                            >
                              <div className={`w-3 h-3 rounded-full bg-white absolute top-0.5 transition-all ${
                                enableMelody ? 'right-0.5' : 'left-0.5'
                              }`} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
            </div>
            <TactileButton
                onClick={onUndo}
                disabled={!canUndo}
                color="indigo"
                icon={<RotateCcw size={18} strokeWidth={2.5} />}
                label="Undo"
                compact
            />
            <TactileButton
                onClick={onClear}
                disabled={voxelCount === 0}
                color="rose"
                icon={<Trash2 size={18} strokeWidth={2.5} />}
                label="Clear"
                compact
            />
            <TactileButton
                onClick={onToggleInfo}
                color={isInfoVisible ? 'indigo' : 'slate'}
                icon={<Info size={18} strokeWidth={2.5} />}
                label="Info"
                compact
            />
            <TactileButton
                onClick={onToggleRotation}
                color={isAutoRotate ? 'sky' : 'slate'}
                icon={isAutoRotate ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
                label={isAutoRotate ? "Pause Cam" : "Play Cam"}
                compact
            />
            <TactileButton
                onClick={onToggleCinematicMode}
                color={isCinematicMode ? 'violet' : 'slate'}
                icon={<Film size={18} strokeWidth={2.5} />}
                label={isCinematicMode ? "Exit Orbit" : "Cinematic"}
                compact
            />
            <TactileButton
                onClick={onShowJson}
                color="slate"
                icon={<Code2 size={18} strokeWidth={2.5} />}
                label="Share"
            />
            <TactileButton
                onClick={onDownloadJson}
                color="emerald"
                icon={<Download size={18} strokeWidth={2.5} />}
                label="Download"
            />
            <TactileButton
                onClick={() => setIsStatsOpen(!isStatsOpen)}
                color={isStatsOpen ? 'indigo' : 'slate'}
                icon={<BarChart3 size={18} strokeWidth={2.5} />}
                label="Stats"
            />
        </div>
      </div>

      {/* --- Loading Indicator --- */}
      {isGenerating && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 animate-in fade-in zoom-in duration-300">
              <div className="bg-white/90 backdrop-blur-md border-2 border-indigo-100 px-8 py-6 rounded-3xl shadow-2xl flex flex-col items-center gap-4 min-w-[280px]">
                  <div className="relative">
                      <div className="absolute inset-0 bg-indigo-200 rounded-full animate-ping opacity-20"></div>
                      <Loader2 size={48} className="text-indigo-500 animate-spin" />
                  </div>
                  <div className="text-center">
                      <h3 className="text-lg font-extrabold text-slate-800">Gemini is Building...</h3>
                      <p className="text-slate-500 font-bold text-sm transition-all duration-300">
                          {LOADING_MESSAGES[loadingMsgIndex]}
                      </p>
                  </div>
              </div>
          </div>
      )}

      {/* --- Bottom Control Center --- */}
      <div className="absolute bottom-8 left-0 w-full flex justify-center items-end pointer-events-none">
        
        <div className="pointer-events-auto transition-all duration-500 ease-in-out transform">
            
            {/* STATE 1: STABLE -> DISMANTLE or EXPLODE */}
            {isStable && (
                 <div className="flex gap-4 animate-in slide-in-from-bottom-10 fade-in duration-300">
                     <BigActionButton 
                        onClick={onDismantle} 
                        icon={<Hammer size={32} strokeWidth={2.5} />} 
                        label="BREAK" 
                        color="rose" 
                     />
                     <BigActionButton 
                        onClick={onExplode} 
                        icon={<Rocket size={32} strokeWidth={2.5} />} 
                        label="EXPLODE" 
                        color="orange" 
                     />
                     <BigActionButton 
                        onClick={onApplyGravity} 
                        icon={<ArrowDownToLine size={32} strokeWidth={2.5} />} 
                        label="GRAVITY" 
                        color="indigo" 
                     />
                 </div>
            )}

             {/* STATE 2: DISMANTLED -> REBUILD */}
            {/* Hide this menu if we are actively rebuilding (animating) or if we are generating new content */}
            {isDismantling && !isGenerating && (
                <div className="flex items-end gap-4 animate-in slide-in-from-bottom-10 fade-in duration-300">
                     <DropdownMenu 
                        icon={<Wrench size={24} />}
                        label="Rebuild"
                        color="emerald"
                        direction="up"
                        big
                     >
                        <div className="px-2 py-1 text-xs font-bold text-slate-400 uppercase tracking-wider">REBUILD PRESETS</div>
                        
                        <div className="px-2 py-1 text-xs font-black text-emerald-500 uppercase tracking-wider mt-1">BIRDS</div>
                        <DropdownItem onClick={() => onRebuild('Eagle')} icon={<Bird size={16}/>} label="Eagle" />
                        <DropdownItem onClick={() => onRebuild('Flamingo')} icon={<Bird size={16}/>} label="Flamingo" />
                        <DropdownItem onClick={() => onRebuild('Parrot')} icon={<Bird size={16}/>} label="Parrot" />
                        <DropdownItem onClick={() => onRebuild('Owl')} icon={<Bird size={16}/>} label="Owl" />
                        <DropdownItem onClick={() => onRebuild('Twins')} icon={<Users size={16}/>} label="Eagles x2" />
                        
                        <div className="h-px bg-slate-100 my-1" />
                        <div className="px-2 py-1 text-xs font-black text-emerald-500 uppercase tracking-wider">ANIMALS</div>
                        <DropdownItem onClick={() => onRebuild('Cat')} icon={<Cat size={16}/>} label="Cat" />
                        <DropdownItem onClick={() => onRebuild('Rabbit')} icon={<Rabbit size={16}/>} label="Rabbit" />
                        <DropdownItem onClick={() => onRebuild('Dog')} icon={<Dog size={16}/>} label="Dog" />
                        <DropdownItem onClick={() => onRebuild('Elephant')} icon={<Dog size={16}/>} label="Elephant" />
                        <DropdownItem onClick={() => onRebuild('Lion')} icon={<Cat size={16}/>} label="Lion" />
                        
                        <div className="h-px bg-slate-100 my-1" />
                        <div className="px-2 py-1 text-xs font-black text-emerald-500 uppercase tracking-wider">PRODUCTS</div>
                        <DropdownItem onClick={() => onRebuild('Camera')} icon={<Camera size={16}/>} label="Camera" />
                        <DropdownItem onClick={() => onRebuild('CoffeeCup')} icon={<Coffee size={16}/>} label="Coffee Cup" />
                        <DropdownItem onClick={() => onRebuild('Rocket')} icon={<Rocket size={16}/>} label="Rocket" />
                        
                        <div className="h-px bg-slate-100 my-1" />
 
                        {/* Custom Rebuilds */}
                        {customRebuilds.length > 0 && (
                            <>
                                <div className="px-2 py-1 text-xs font-bold text-slate-400 uppercase tracking-wider">CUSTOM REBUILDS</div>
                                {customRebuilds.map((model, idx) => (
                                    <DropdownItem 
                                        key={`rebuild-${idx}`} 
                                        onClick={() => onSelectCustomRebuild(model)} 
                                        icon={<History size={18}/>} 
                                        label={model.name}
                                        truncate 
                                    />
                                ))}
                                <div className="h-px bg-slate-100 my-1" />
                            </>
                        )}
 
                        <DropdownItem onClick={onPromptMorph} icon={<Wand2 size={18}/>} label="New rebuild" highlight />
                     </DropdownMenu>
                </div>
            )}
        </div>
      </div>

      {/* --- Floating Zoom & Env Controls (Middle-Right) --- */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-2 pointer-events-auto z-40">
          <div className="bg-white/95 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200/60 shadow-xl flex flex-col gap-1.5 overflow-y-auto max-h-[75vh] custom-scrollbar pr-0.5">
              <button
                  onClick={onZoomIn}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 transition-all active:scale-95 border border-slate-100"
                  title="Zoom In"
              >
                  <ZoomIn size={20} strokeWidth={2.5} />
              </button>
              <button
                  onClick={onZoomOut}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 transition-all active:scale-95 border border-slate-100"
                  title="Zoom Out"
              >
                  <ZoomOut size={20} strokeWidth={2.5} />
              </button>

              <button
                  onClick={onResetCamera}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 transition-all active:scale-95 border border-slate-100"
                  title="Reset Camera"
              >
                  <RotateCcw size={18} strokeWidth={2.5} />
              </button>

              <button
                  onClick={onCenterView}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-indigo-50 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50/50 transition-all active:scale-95 border border-indigo-100/50"
                  title="Center View on Voxel Model"
              >
                  <Focus size={18} strokeWidth={2.5} />
              </button>

              <button
                  onClick={onToggleCinematicMode}
                  className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all active:scale-95 border ${
                      isCinematicMode
                          ? 'bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white hover:shadow-lg hover:shadow-violet-500/20 hover:scale-105 border-transparent'
                          : 'bg-slate-50 hover:bg-violet-50 text-slate-700 hover:text-violet-600 border-slate-100'
                  }`}
                  title={isCinematicMode ? "Exit Cinematic Orbit" : "Trigger Cinematic Orbit"}
              >
                  <Film size={18} strokeWidth={2.5} />
              </button>

              <button
                  onClick={onEnterVR}
                  className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all active:scale-95 border ${
                    isVRSupported 
                      ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white hover:shadow-lg hover:shadow-indigo-500/20 hover:scale-105 border-transparent' 
                      : 'bg-slate-50 text-slate-400 hover:text-slate-500 border-slate-100 cursor-not-allowed opacity-60'
                  }`}
                  title={isVRSupported ? "View in VR (WebXR)" : "VR Mode (requires WebXR compatible browser or VR headset)"}
              >
                  <Glasses size={20} strokeWidth={2} />
              </button>

              <button
                  onClick={onCaptureScreenshot}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 transition-all active:scale-95 border border-slate-100"
                  title="Capture PNG Screenshot"
              >
                  <Camera size={18} strokeWidth={2.5} />
              </button>

              <button
                  onClick={toggleFullscreen}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 transition-all active:scale-95 border border-slate-100"
                  title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
              >
                  {isFullscreen ? <Minimize2 size={18} strokeWidth={2.5} /> : <Maximize2 size={18} strokeWidth={2.5} />}
              </button>

              <button
                  onClick={() => {
                    setIsExportOpen(!isExportOpen);
                    setIsLightingOpen(false);
                    setIsScrollOpen(false);
                  }}
                  className={`w-10 h-10 flex items-center justify-center rounded-xl transition-all active:scale-95 border ${
                    isExportOpen 
                      ? 'bg-rose-500 text-white border-rose-600 shadow-md' 
                      : 'bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-600 border-slate-100'
                  }`}
                  title="Export High-Res Transparent Image"
              >
                  <Share2 size={18} strokeWidth={2.5} />
              </button>
              
              <div className="h-px bg-slate-200/60 my-0.5 mx-1" />

              <button
                  onClick={onToggleEnvironment}
                  className="w-10 h-11 flex flex-col items-center justify-center rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 transition-all active:scale-95 border border-slate-100"
                  title={`Toggle Background: Current ${envMode}`}
              >
                  {envMode === 'light' && <Sun size={18} className="text-amber-500" strokeWidth={2.5} />}
                  {envMode === 'dark' && <Moon size={18} className="text-indigo-500" strokeWidth={2.5} />}
                  {envMode === 'grid' && <Grid size={18} className="text-emerald-500" strokeWidth={2.5} />}
                  <span className="text-[8px] font-black uppercase tracking-tighter mt-0.5 leading-none">{envMode}</span>
              </button>

              <div className="h-px bg-slate-200/60 my-0.5 mx-1" />

              <button
                  onClick={() => {
                    setIsLightingOpen(!isLightingOpen);
                    setIsExportOpen(false);
                    setIsScrollOpen(false);
                  }}
                  className={`w-10 h-11 flex flex-col items-center justify-center rounded-xl transition-all active:scale-95 border ${
                    isLightingOpen 
                      ? 'bg-amber-500 text-white border-amber-600 shadow-md' 
                      : 'bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-600 border-slate-100'
                  }`}
                  title="Adjust Ambient Lighting and Atmosphere"
              >
                  <Sun size={18} strokeWidth={2.5} />
                  <span className="text-[8px] font-black uppercase tracking-tighter mt-0.5 leading-none">Light</span>
              </button>

              <div className="h-px bg-slate-200/60 my-0.5 mx-1" />

              <button
                  onClick={onTogglePaintMode}
                  className={`w-10 h-11 flex flex-col items-center justify-center rounded-xl transition-all active:scale-95 border ${
                    isPaintMode 
                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-md' 
                      : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 border-slate-100'
                  }`}
                  title="Toggle Painting/Coloring Mode"
              >
                  <Paintbrush size={18} strokeWidth={2.5} />
                  <span className="text-[8px] font-black uppercase tracking-tighter mt-0.5 leading-none">Paint</span>
              </button>

              <div className="h-px bg-slate-200/60 my-0.5 mx-1" />

              <button
                  onClick={onToggleMagnifier}
                  className={`w-10 h-11 flex flex-col items-center justify-center rounded-xl transition-all active:scale-95 border ${
                    isMagnifierEnabled 
                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-md' 
                      : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 border-slate-100'
                  }`}
                  title="Toggle Magnifying Lens (follows cursor, 2.5x Zoom)"
              >
                  <Search size={18} strokeWidth={2.5} />
                  <span className="text-[8px] font-black uppercase tracking-tighter mt-0.5 leading-none">Lens</span>
              </button>

              <div className="h-px bg-slate-200/60 my-0.5 mx-1" />

              <button
                  onClick={() => {
                    setIsScrollOpen(!isScrollOpen);
                    setIsLightingOpen(false);
                    setIsExportOpen(false);
                  }}
                  className={`w-10 h-11 flex flex-col items-center justify-center rounded-xl transition-all active:scale-95 border ${
                    isScrollOpen 
                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-md' 
                      : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 border-slate-100'
                  }`}
                  title="Choose Mouse Scroll Wheel Action"
              >
                  <Mouse size={18} strokeWidth={2.5} />
                  <span className="text-[8px] font-black uppercase tracking-tighter mt-0.5 leading-none">Scroll</span>
              </button>
          </div>

          <AnimatePresence>
            {isScrollOpen && (
              <motion.div
                initial={{ opacity: 0, x: 20, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 20, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-14 top-1/2 -translate-y-1/2 w-72 bg-white/95 backdrop-blur-md p-4 rounded-3xl border border-slate-200/60 shadow-2xl flex flex-col gap-4 text-slate-700 select-none pointer-events-auto"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Mouse size={16} className="text-indigo-600" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-800">Scroll Option</span>
                  </div>
                  <button 
                    onClick={() => setIsScrollOpen(false)}
                    className="text-[10px] text-slate-400 hover:text-slate-600 font-extrabold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Options list */}
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => {
                      onChangeScrollAction('zoom');
                      setIsScrollOpen(false);
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                      scrollAction === 'zoom'
                        ? 'bg-indigo-50 border-indigo-200 shadow-sm'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-100'
                    }`}
                  >
                    <div className={`p-2 rounded-xl shrink-0 ${
                      scrollAction === 'zoom' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-400 border border-slate-200'
                    }`}>
                      <ZoomIn size={16} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-black text-slate-800">Zoom Camera</span>
                      <span className="text-[10px] text-slate-400 font-bold mt-0.5 leading-tight">
                        Scroll to zoom camera in and out of the 3D model
                      </span>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      onChangeScrollAction('color');
                      setIsScrollOpen(false);
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                      scrollAction === 'color'
                        ? 'bg-indigo-50 border-indigo-200 shadow-sm'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-100'
                    }`}
                  >
                    <div className={`p-2 rounded-xl shrink-0 ${
                      scrollAction === 'color' ? 'bg-indigo-600 text-white' : 'bg-white text-slate-400 border border-slate-200'
                    }`}>
                      <Paintbrush size={16} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-black text-slate-800">Cycle Swatch Colors</span>
                      <span className="text-[10px] text-slate-400 font-bold mt-0.5 leading-tight">
                        Scroll to cycle through active palette paint swatches
                      </span>
                    </div>
                  </button>

                  <button
                    onClick={() => {
                      onChangeScrollAction('disabled');
                      setIsScrollOpen(false);
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                      scrollAction === 'disabled'
                        ? 'bg-indigo-50 border-indigo-200 shadow-sm'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-100'
                    }`}
                  >
                    <div className={`p-2 rounded-xl shrink-0 ${
                      scrollAction === 'disabled' ? 'bg-slate-700 text-white' : 'bg-white text-slate-400 border border-slate-200'
                    }`}>
                      <SlidersHorizontal size={16} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-xs font-black text-slate-800">Disable Scrolling</span>
                      <span className="text-[10px] text-slate-400 font-bold mt-0.5 leading-tight">
                        Disable scroll interactions on the scene completely
                      </span>
                    </div>
                  </button>
                </div>
              </motion.div>
            )}

            {isLightingOpen && (
              <motion.div
                initial={{ opacity: 0, x: 20, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 20, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-14 top-1/2 -translate-y-1/2 w-72 bg-white/95 backdrop-blur-md p-4 rounded-3xl border border-slate-200/60 shadow-2xl flex flex-col gap-4 text-slate-700 select-none pointer-events-auto"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Sun size={16} className="text-amber-500" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-800">Lighting & Atmosphere</span>
                  </div>
                  <button 
                    onClick={() => setIsLightingOpen(false)}
                    className="text-[10px] text-slate-400 hover:text-slate-600 font-extrabold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Time of Day Slider */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Time of Day</span>
                    <div className="flex items-center gap-1 bg-indigo-50 px-2 py-0.5 rounded-lg border border-indigo-100">
                      <span className="text-[10px] font-black text-indigo-700 uppercase tracking-tight">
                        {(() => {
                          const { timeStr, label } = formatTimeOfDay(timeOfDay);
                          return `${label} (${timeStr})`;
                        })()}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs">🌙</span>
                    <input
                      type="range"
                      min="0.0"
                      max="24.0"
                      step="0.1"
                      value={timeOfDay}
                      onChange={(e) => onChangeTimeOfDay?.(parseFloat(e.target.value))}
                      className="flex-1 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                    <span className="text-xs">☀️</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 mt-0.5">
                    <button
                      onClick={() => onChangeTimeOfDay?.(8.0)}
                      className={`py-1 text-[9px] font-bold rounded-lg border transition-all cursor-pointer ${
                        timeOfDay >= 6 && timeOfDay < 11
                          ? 'bg-amber-50 border-amber-200 text-amber-700 shadow-sm'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-100 text-slate-500'
                      }`}
                    >
                      🌅 Morn
                    </button>
                    <button
                      onClick={() => onChangeTimeOfDay?.(12.0)}
                      className={`py-1 text-[9px] font-bold rounded-lg border transition-all cursor-pointer ${
                        timeOfDay >= 11 && timeOfDay < 15
                          ? 'bg-sky-50 border-sky-200 text-sky-700 shadow-sm'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-100 text-slate-500'
                      }`}
                    >
                      ☀️ Noon
                    </button>
                    <button
                      onClick={() => onChangeTimeOfDay?.(18.0)}
                      className={`py-1 text-[9px] font-bold rounded-lg border transition-all cursor-pointer ${
                        timeOfDay >= 17 && timeOfDay < 20
                          ? 'bg-rose-50 border-rose-200 text-rose-700 shadow-sm'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-100 text-slate-500'
                      }`}
                    >
                      🌆 Sunset
                    </button>
                    <button
                      onClick={() => onChangeTimeOfDay?.(23.0)}
                      className={`py-1 text-[9px] font-bold rounded-lg border transition-all cursor-pointer ${
                        timeOfDay >= 20 || timeOfDay < 5
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm'
                          : 'bg-slate-50 hover:bg-slate-100 border-slate-100 text-slate-500'
                      }`}
                    >
                      🌙 Night
                    </button>
                  </div>
                </div>

                <div className="h-px bg-slate-100" />

                {/* Ambient Light Intensity Slider */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Ambient Intensity</span>
                    <span className="text-xs font-black font-mono text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded-lg">
                      {ambientIntensity.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Sun size={14} className="text-slate-400" />
                    <input
                      type="range"
                      min="0.0"
                      max="2.0"
                      step="0.05"
                      value={ambientIntensity}
                      onChange={(e) => onChangeAmbientIntensity(parseFloat(e.target.value))}
                      className="flex-1 h-1.5 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                    />
                    <Sun size={18} className="text-slate-600" />
                  </div>
                </div>

                {/* Atmosphere Presets */}
                <div className="flex flex-col gap-1.5 border-t border-slate-100/80 pt-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Preset Atmospheres</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {/* Soft */}
                    <button
                      onClick={() => onChangeLightingMode('soft')}
                      className={`px-2 py-2 rounded-xl text-xs font-black tracking-tight border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        lightingMode === 'soft'
                          ? 'bg-amber-50 border-amber-200 text-amber-700 shadow-sm shadow-amber-100'
                          : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      <span>Soft</span>
                    </button>

                    {/* Neutral */}
                    <button
                      onClick={() => onChangeLightingMode('neutral')}
                      className={`px-2.5 py-2 rounded-xl text-xs font-black tracking-tight border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        lightingMode === 'neutral'
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm shadow-indigo-100'
                          : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                      <span>Neutral</span>
                    </button>

                    {/* Dramatic */}
                    <button
                      onClick={() => onChangeLightingMode('dramatic')}
                      className={`px-2.5 py-2 rounded-xl text-xs font-black tracking-tight border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        lightingMode === 'dramatic'
                          ? 'bg-rose-50 border-rose-200 text-rose-700 shadow-sm shadow-rose-100'
                          : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                      <span>Dramatic</span>
                    </button>
                  </div>
                </div>

                {/* Surface Texture Rendering Styles */}
                <div className="flex flex-col gap-1.5 border-t border-slate-100/80 pt-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Surface Texture</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {/* Matte */}
                    <button
                      onClick={() => onSetSurfaceTexture('matte')}
                      className={`px-2 py-2 rounded-xl text-xs font-black tracking-tight border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        surfaceTexture === 'matte'
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm shadow-indigo-100'
                          : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                      <span>Matte</span>
                    </button>

                    {/* Glossy */}
                    <button
                      onClick={() => onSetSurfaceTexture('glossy')}
                      className={`px-2 py-2 rounded-xl text-xs font-black tracking-tight border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        surfaceTexture === 'glossy'
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm shadow-indigo-100'
                          : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
                      <span>Glossy</span>
                    </button>

                    {/* Emissive */}
                    <button
                      onClick={() => onSetSurfaceTexture('emissive')}
                      className={`px-2 py-2 rounded-xl text-xs font-black tracking-tight border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        surfaceTexture === 'emissive'
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-sm shadow-indigo-100'
                          : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Emissive</span>
                    </button>
                  </div>

                  {surfaceTexture === 'emissive' && (
                    <div className="flex flex-col gap-1.5 mt-2 bg-emerald-500/5 p-2.5 rounded-xl border border-emerald-500/10">
                      <div className="flex items-center justify-between">
                        <span className="text-[9px] font-extrabold uppercase tracking-wider text-emerald-600/80">Breathing Pulse</span>
                        <span className={`text-[8px] font-mono font-bold uppercase px-1 py-0.5 rounded ${
                          emissivePulseEnabled ? 'text-emerald-600 bg-emerald-100' : 'text-slate-400 bg-slate-100'
                        }`}>
                          {emissivePulseEnabled ? 'Active' : 'Off'}
                        </span>
                      </div>
                      <button
                        onClick={onToggleEmissivePulse}
                        className={`w-full py-1.5 text-[10px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 border active:scale-[0.98] cursor-pointer ${
                          emissivePulseEnabled
                            ? 'bg-emerald-500 text-white border-emerald-600 shadow-sm'
                            : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                        }`}
                        title="Smoothly fade light intensity in and out to mimic a breathing organic model"
                      >
                        <span className="text-xs">🌬️</span>
                        <span>{emissivePulseEnabled ? 'Disable Breathing Pulse' : 'Enable Breathing Pulse'}</span>
                      </button>
                      <span className="text-[8px] text-slate-400 leading-normal">
                        Smoothly fades the emissive light intensity in and out like a breathing organism.
                      </span>
                    </div>
                  )}
                </div>

                {/* Environment Soundscapes */}
                <div className="flex flex-col gap-1.5 border-t border-slate-100/80 pt-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Environment Soundscapes</span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {/* Forest */}
                    <button
                      onClick={() => onSelectSoundPreset('forest')}
                      className={`px-2 py-2 rounded-xl text-xs font-black tracking-tight border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        soundPreset === 'forest'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-sm shadow-emerald-100'
                          : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Forest</span>
                    </button>

                    {/* Ocean */}
                    <button
                      onClick={() => onSelectSoundPreset('ocean')}
                      className={`px-2.5 py-2 rounded-xl text-xs font-black tracking-tight border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        soundPreset === 'ocean'
                          ? 'bg-cyan-50 border-cyan-200 text-cyan-700 shadow-sm shadow-cyan-100'
                          : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                      <span>Ocean</span>
                    </button>

                    {/* City */}
                    <button
                      onClick={() => onSelectSoundPreset('city')}
                      className={`px-2.5 py-2 rounded-xl text-xs font-black tracking-tight border transition-all flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        soundPreset === 'city'
                          ? 'bg-fuchsia-50 border-fuchsia-200 text-fuchsia-700 shadow-sm shadow-fuchsia-100'
                          : 'bg-slate-50/50 hover:bg-slate-50 border-slate-100 text-slate-500 hover:text-slate-700'
                      }`}
                    >
                      <div className="w-1.5 h-1.5 rounded-full bg-fuchsia-400" />
                      <span>City</span>
                    </button>
                  </div>

                  {/* Sidebar Intensities Controls */}
                  <div className="flex flex-col gap-2 mt-1.5 bg-slate-50/60 p-2 rounded-xl border border-slate-100/50">
                    {soundPreset === 'forest' && (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold">
                          <span>🌲 Whispering Wind</span>
                          <span className="font-mono text-emerald-600 font-black">{Math.round(ambientWindIntensity * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min="0.0"
                          max="1.0"
                          step="0.05"
                          value={ambientWindIntensity}
                          onChange={(e) => onAmbientWindIntensityChange(parseFloat(e.target.value))}
                          className="w-full h-1 bg-slate-200/80 rounded-lg appearance-none cursor-pointer accent-emerald-500"
                        />
                      </div>
                    )}
                    {soundPreset === 'ocean' && (
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold">
                            <span>💨 Sea Breeze / Gale</span>
                            <span className="font-mono text-cyan-600 font-black">{Math.round(ambientWindIntensity * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min="0.0"
                            max="1.0"
                            step="0.05"
                            value={ambientWindIntensity}
                            onChange={(e) => onAmbientWindIntensityChange(parseFloat(e.target.value))}
                            className="w-full h-1 bg-slate-200/80 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                          />
                        </div>
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold">
                            <span>🌊 Rolling Wave Swell</span>
                            <span className="font-mono text-cyan-600 font-black">{Math.round(ambientWaveIntensity * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min="0.0"
                            max="1.0"
                            step="0.05"
                            value={ambientWaveIntensity}
                            onChange={(e) => onAmbientWaveIntensityChange(parseFloat(e.target.value))}
                            className="w-full h-1 bg-slate-200/80 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                          />
                        </div>
                      </div>
                    )}
                    {soundPreset === 'city' && (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[10px] text-slate-500 font-bold">
                          <span>🚗 Cyber Street Noise</span>
                          <span className="font-mono text-fuchsia-600 font-black">{Math.round(ambientCityNoiseIntensity * 100)}%</span>
                        </div>
                        <input
                          type="range"
                          min="0.0"
                          max="1.0"
                          step="0.05"
                          value={ambientCityNoiseIntensity}
                          onChange={(e) => onAmbientCityNoiseIntensityChange(parseFloat(e.target.value))}
                          className="w-full h-1 bg-slate-200/80 rounded-lg appearance-none cursor-pointer accent-fuchsia-500"
                        />
                      </div>
                    )}
                  </div>

                  <div className="text-[9px] text-slate-400 leading-normal mt-1">
                    Procedurally synthesized ambient drones, chords, and background effects tailored to your style.
                  </div>
                </div>

                {/* Wind Streaks Toggle */}
                <div className="flex flex-col gap-1.5 border-t border-slate-100/80 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Wind Streaks</span>
                    <button
                      onClick={onToggleWind}
                      className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        isWindEnabled ? 'bg-indigo-600' : 'bg-slate-200'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          isWindEnabled ? 'translate-x-4.5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="text-[9px] text-slate-400 leading-normal">
                    Simulates swift ambient breeze streaks flowing past the model to enhance the outdoor flight sensation.
                  </div>
                </div>

                {/* Weather Overlay Section */}
                <div className="flex flex-col gap-2 border-t border-slate-100/80 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Weather Overlay</span>
                    <span className="text-[9px] font-mono font-bold uppercase text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded-md">
                      {weatherMode === 'none' ? 'Clear' : weatherMode}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100/60 rounded-xl border border-slate-200/20">
                    <button
                      onClick={() => onSetWeatherMode('none')}
                      className={`py-1.5 text-xs font-bold rounded-lg transition-all active:scale-95 ${
                        weatherMode === 'none'
                          ? 'bg-white text-slate-800 shadow-sm border border-slate-200/50'
                          : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/30'
                      }`}
                    >
                      ☀️ Clear
                    </button>
                    <button
                      onClick={() => onSetWeatherMode('rain')}
                      className={`py-1.5 text-xs font-bold rounded-lg transition-all active:scale-95 ${
                        weatherMode === 'rain'
                          ? 'bg-white text-indigo-600 shadow-sm border border-indigo-200/50'
                          : 'text-slate-500 hover:text-indigo-600 hover:bg-indigo-50/30'
                      }`}
                    >
                      🌧️ Rain
                    </button>
                    <button
                      onClick={() => onSetWeatherMode('snow')}
                      className={`py-1.5 text-xs font-bold rounded-lg transition-all active:scale-95 ${
                        weatherMode === 'snow'
                          ? 'bg-white text-sky-600 shadow-sm border border-sky-200/50'
                          : 'text-slate-500 hover:text-sky-600 hover:bg-sky-50/30'
                      }`}
                    >
                      ❄️ Snow
                    </button>
                  </div>
                  <div className="text-[9px] text-slate-400 leading-normal">
                    Spawns falling rain streaks or slow swirling snow particles into the 3D scene.
                  </div>
                </div>

                {/* Color Spectrum Cycle Section */}
                <div className="flex flex-col gap-2 border-t border-slate-100/80 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Color Cycle Spectrum</span>
                    <button
                      onClick={onToggleColorCycle}
                      className={`relative inline-flex h-5.5 w-10 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        isColorCycleEnabled ? 'bg-indigo-600' : 'bg-slate-200'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
                          isColorCycleEnabled ? 'translate-x-4.5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                  <div className="text-[9px] text-slate-400 leading-normal">
                    Smoothly transitions voxel colors through the HSL spectrum with a gorgeous spatial wave effect.
                  </div>
                </div>

                {/* Scroll Wheel Action Section */}
                <div className="flex flex-col gap-2 border-t border-slate-100/80 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Scroll Wheel Action</span>
                    <span className="text-[9px] font-mono font-bold uppercase text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded-md">
                      {scrollAction === 'zoom' ? 'Zoom' : scrollAction === 'color' ? 'Cycle Colors' : 'Disabled'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100/60 rounded-xl border border-slate-200/20">
                    <button
                      onClick={() => onChangeScrollAction('zoom')}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5 ${
                        scrollAction === 'zoom'
                          ? 'bg-white text-indigo-600 shadow-sm border border-indigo-200/50'
                          : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/30'
                      }`}
                      title="Scroll wheel zooms camera in & out"
                    >
                      <span className="text-xs">🔍</span>
                      <span className="text-[9px]">Zoom</span>
                    </button>
                    <button
                      onClick={() => onChangeScrollAction('color')}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5 ${
                        scrollAction === 'color'
                          ? 'bg-white text-indigo-600 shadow-sm border border-indigo-200/50'
                          : 'text-slate-500 hover:text-indigo-600 hover:bg-indigo-50/30'
                      }`}
                      title="Scroll wheel cycles through active paint color swatches"
                    >
                      <span className="text-xs">🎨</span>
                      <span className="text-[9px]">Colors</span>
                    </button>
                    <button
                      onClick={() => onChangeScrollAction('disabled')}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5 ${
                        scrollAction === 'disabled'
                          ? 'bg-white text-slate-700 shadow-sm border border-slate-200/50'
                          : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/30'
                      }`}
                      title="Disables mouse-wheel scroll interactions on the scene"
                    >
                      <span className="text-xs">🔒</span>
                      <span className="text-[9px]">Disable</span>
                    </button>
                  </div>
                  <div className="text-[9px] text-slate-400 leading-normal">
                    Choose what happens when scrolling with your mouse wheel over the 3D scene.
                  </div>
                </div>

                {/* Mirror Mode Toggle Section */}
                <div className="flex flex-col gap-2 border-t border-slate-100/80 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Mirror Mode Symmetry</span>
                    <span className="text-[9px] font-mono font-bold uppercase text-indigo-500 bg-indigo-50 px-1.5 py-0.5 rounded-md">
                      {mirrorMode === 'none' ? 'None' : mirrorMode === 'x' ? 'X-Axis' : mirrorMode === 'y' ? 'Y-Axis' : 'X & Y Axes'}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100/60 rounded-xl border border-slate-200/20">
                    <button
                      onClick={() => onChangeMirrorMode('none')}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5 ${
                        mirrorMode === 'none'
                          ? 'bg-white text-slate-700 shadow-sm border border-slate-200/50'
                          : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/30'
                      }`}
                      title="Disable Mirror Mode symmetry"
                    >
                      <span className="text-xs">❌</span>
                      <span className="text-[9px]">Off</span>
                    </button>
                    <button
                      onClick={() => onChangeMirrorMode('x')}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5 ${
                        mirrorMode === 'x'
                          ? 'bg-white text-indigo-600 shadow-sm border border-indigo-200/50'
                          : 'text-slate-500 hover:text-indigo-600 hover:bg-indigo-50/30'
                      }`}
                      title="Automatically mirror voxel painting across the X-axis (left-right)"
                    >
                      <span className="text-xs">↔️</span>
                      <span className="text-[9px]">X-Axis</span>
                    </button>
                    <button
                      onClick={() => onChangeMirrorMode('y')}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5 ${
                        mirrorMode === 'y'
                          ? 'bg-white text-indigo-600 shadow-sm border border-indigo-200/50'
                          : 'text-slate-500 hover:text-indigo-600 hover:bg-indigo-50/30'
                      }`}
                      title="Automatically mirror voxel painting across the Y-axis (top-bottom)"
                    >
                      <span className="text-xs">↕️</span>
                      <span className="text-[9px]">Y-Axis</span>
                    </button>
                    <button
                      onClick={() => onChangeMirrorMode('xy')}
                      className={`py-1.5 text-[10px] font-bold rounded-lg transition-all active:scale-95 flex flex-col items-center justify-center gap-0.5 ${
                        mirrorMode === 'xy'
                          ? 'bg-white text-indigo-600 shadow-sm border border-indigo-200/50'
                          : 'text-slate-500 hover:text-indigo-600 hover:bg-indigo-50/30'
                      }`}
                      title="Automatically mirror voxel painting across both X and Y axes"
                    >
                      <span className="text-xs">🔄</span>
                      <span className="text-[9px]">X & Y</span>
                    </button>
                  </div>
                  <div className="text-[9px] text-slate-400 leading-normal">
                    Replicates voxel painting across the X or Y axis for symmetric design creation.
                  </div>
                </div>

                {/* Random Rotation Mode Toggle Section */}
                <div className="flex flex-col gap-2 border-t border-slate-100/80 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Random Voxel Rotation</span>
                    <span className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded-md ${
                      randomRotationEnabled ? 'text-emerald-500 bg-emerald-50' : 'text-slate-500 bg-slate-100'
                    }`}>
                      {randomRotationEnabled ? 'Active' : 'Disabled'}
                    </span>
                  </div>
                  <button
                    onClick={onToggleRandomRotation}
                    className={`py-2 text-[10px] font-bold rounded-xl transition-all active:scale-95 flex items-center justify-center gap-2 border ${
                      randomRotationEnabled
                        ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30 shadow-sm'
                        : 'bg-slate-100/60 text-slate-600 border-slate-200/20 hover:bg-slate-200/30'
                    }`}
                    title="Causes newly placed or rendered voxels to be slightly rotated for a messy or hand-crafted look"
                  >
                    <span className="text-sm">🎲</span>
                    <span>{randomRotationEnabled ? 'Disable Random Rotation' : 'Enable Random Rotation'}</span>
                  </button>
                  <div className="text-[9px] text-slate-400 leading-normal">
                    Applies minor random rotations to voxel axes for an organic, textured, and slightly messy look.
                  </div>
                </div>

                {/* Extra descriptive tip */}
                <div className="text-[9px] text-slate-400 font-medium leading-normal bg-slate-50 p-2 rounded-xl border border-slate-100">
                  Adjust ambient light intensity manually or choose a preset. <strong className="text-slate-500">Dramatic</strong> casts cool, deep shadows, <strong className="text-slate-500">Soft</strong> spreads a warm, uniform glow, and <strong className="text-slate-500">Neutral</strong> is clean and natural.
                </div>
              </motion.div>
            )}

            {isExportOpen && (
              <motion.div
                initial={{ opacity: 0, x: 20, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 20, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute right-14 top-1/2 -translate-y-1/2 w-80 bg-white/95 backdrop-blur-md p-4 rounded-3xl border border-slate-200/60 shadow-2xl flex flex-col gap-4 text-slate-700 select-none pointer-events-auto z-50"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Share2 size={16} className="text-rose-500" />
                    <span className="text-xs font-black uppercase tracking-wider text-slate-800">Export & Share</span>
                  </div>
                  <button 
                    onClick={() => setIsExportOpen(false)}
                    className="text-[10px] text-slate-400 hover:text-slate-600 font-extrabold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">
                  Select Social Media Preset
                </div>

                {/* Grid of presets */}
                <div className="flex flex-col gap-2">
                  {/* Instagram / Square */}
                  <button
                    onClick={() => {
                      onExportHighRes(1080, 1080, 'instagram_feed');
                    }}
                    className="w-full p-2.5 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-rose-50/30 hover:border-rose-200/50 flex items-center justify-between transition-all active:scale-98 group text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center font-bold text-xs group-hover:scale-110 transition-transform">
                        1:1
                      </div>
                      <div className="flex flex-col leading-tight">
                        <span className="text-xs font-bold text-slate-700">Instagram Feed</span>
                        <span className="text-[10px] text-slate-400 font-semibold">Square • 1080 × 1080 px</span>
                      </div>
                    </div>
                    <ArrowDownToLine size={16} className="text-slate-400 group-hover:text-rose-500 group-hover:translate-y-0.5 transition-all" />
                  </button>

                  {/* Pinterest / Story */}
                  <button
                    onClick={() => {
                      onExportHighRes(1080, 1920, 'instagram_story');
                    }}
                    className="w-full p-2.5 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-amber-50/30 hover:border-amber-200/50 flex items-center justify-between transition-all active:scale-98 group text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-xs group-hover:scale-110 transition-transform">
                        9:16
                      </div>
                      <div className="flex flex-col leading-tight">
                        <span className="text-xs font-bold text-slate-700">IG Story & TikTok</span>
                        <span className="text-[10px] text-slate-400 font-semibold">Vertical • 1080 × 1920 px</span>
                      </div>
                    </div>
                    <ArrowDownToLine size={16} className="text-slate-400 group-hover:text-amber-500 group-hover:translate-y-0.5 transition-all" />
                  </button>

                  {/* Landscape / Twitter */}
                  <button
                    onClick={() => {
                      onExportHighRes(1200, 675, 'twitter_landscape');
                    }}
                    className="w-full p-2.5 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-sky-50/30 hover:border-sky-200/50 flex items-center justify-between transition-all active:scale-98 group text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-500 flex items-center justify-center font-bold text-xs group-hover:scale-110 transition-transform">
                        16:9
                      </div>
                      <div className="flex flex-col leading-tight">
                        <span className="text-xs font-bold text-slate-700">X (Twitter) / LinkedIn</span>
                        <span className="text-[10px] text-slate-400 font-semibold">Landscape • 1200 × 675 px</span>
                      </div>
                    </div>
                    <ArrowDownToLine size={16} className="text-slate-400 group-hover:text-sky-500 group-hover:translate-y-0.5 transition-all" />
                  </button>

                  {/* 4K HD Print */}
                  <button
                    onClick={() => {
                      onExportHighRes(3840, 2160, 'uhd_render');
                    }}
                    className="w-full p-2.5 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-indigo-50/30 hover:border-indigo-200/50 flex items-center justify-between transition-all active:scale-98 group text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-500 flex items-center justify-center font-bold text-xs group-hover:scale-110 transition-transform">
                        UHD
                      </div>
                      <div className="flex flex-col leading-tight">
                        <span className="text-xs font-bold text-slate-700">Ultra HD Print Render</span>
                        <span className="text-[10px] text-slate-400 font-semibold">Crisp 4K • 3840 × 2160 px</span>
                      </div>
                    </div>
                    <ArrowDownToLine size={16} className="text-slate-400 group-hover:text-indigo-500 group-hover:translate-y-0.5 transition-all" />
                  </button>
                </div>

                {/* Explanatory badge */}
                <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-100/85 flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 text-[9px] font-black text-rose-500 uppercase tracking-wider">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                    Transparent Alpha Channel
                  </div>
                  <div className="text-[9px] text-slate-400 leading-normal font-medium">
                    Exports feature a <strong className="text-slate-500">fully transparent background</strong> of the model itself. Perfect for designing stickers, composite renders, or direct sharing on custom social backgrounds!
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
      </div>

      {/* --- Paint Color Palette (Bottom Center) --- */}
      {isPaintMode && (
        <div className="absolute bottom-32 left-1/2 -translate-x-1/2 z-40 pointer-events-auto animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className="bg-white/95 backdrop-blur-md px-5 py-4 rounded-3xl border border-slate-200/60 shadow-2xl flex flex-col gap-3 items-center w-80 sm:w-96">
            <div className="text-[10px] font-black text-slate-400 uppercase tracking-wider text-center flex items-center gap-1.5 leading-none mb-1">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
              Paint Mode: Click any voxel in the scene to paint it
            </div>
            
            <div className="flex flex-col gap-3 w-full">
              {/* Row 1: Model Colors */}
              {modelColors.length > 0 && (
                <div className="flex flex-col gap-1 border-t border-slate-100/80 pt-2">
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">Model Colors</span>
                  <div className="flex flex-wrap items-center gap-1.5 max-h-[72px] overflow-y-auto custom-scrollbar">
                    {modelColors.map((color) => {
                      const isSelected = activeColor.toLowerCase() === color.toLowerCase();
                      return (
                        <button
                          key={`model-${color}`}
                          onClick={() => onSetActiveColor(color)}
                          className="w-6 h-6 rounded-full border-2 transition-all hover:scale-110 active:scale-95 shadow-sm relative shrink-0"
                          style={{ 
                            backgroundColor: color,
                            borderColor: isSelected ? '#4f46e5' : '#e2e8f0' 
                          }}
                          title={`Model Color: ${color}`}
                        >
                          {isSelected && (
                            <span className="absolute inset-0 m-auto w-1.5 h-1.5 bg-white rounded-full shadow-sm" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Row 2: Recent Colors */}
              {recentColors.length > 0 && (
                <div className="flex flex-col gap-1 border-t border-slate-100/80 pt-2">
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">Recently Used</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {recentColors.map((color) => {
                      const isSelected = activeColor.toLowerCase() === color.toLowerCase();
                      return (
                        <button
                          key={`recent-${color}`}
                          onClick={() => onSetActiveColor(color)}
                          className="w-6 h-6 rounded-full border-2 transition-all hover:scale-110 active:scale-95 shadow-sm relative shrink-0"
                          style={{ 
                            backgroundColor: color,
                            borderColor: isSelected ? '#4f46e5' : '#e2e8f0' 
                          }}
                          title={`Recent: ${color}`}
                        >
                          {isSelected && (
                            <span className="absolute inset-0 m-auto w-1.5 h-1.5 bg-white rounded-full shadow-sm" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Row 3: Standard Presets */}
              <div className="flex flex-col gap-1 border-t border-slate-100/80 pt-2">
                <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">Standard Presets</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {PRESET_COLORS.map((color) => {
                    const isSelected = activeColor.toLowerCase() === color.toLowerCase();
                    return (
                      <button
                        key={`preset-${color}`}
                        onClick={() => onSetActiveColor(color)}
                        className="w-6 h-6 rounded-full border-2 transition-all hover:scale-110 active:scale-95 shadow-sm relative shrink-0"
                        style={{ 
                          backgroundColor: color,
                          borderColor: isSelected ? '#4f46e5' : '#e2e8f0' 
                        }}
                        title={`Preset: ${color}`}
                      >
                        {isSelected && (
                          <span className="absolute inset-0 m-auto w-1.5 h-1.5 bg-white rounded-full shadow-sm" />
                        )}
                      </button>
                    );
                  })}
                  
                  <div className="w-px h-5 bg-slate-200 mx-1 shrink-0" />
                  
                  <div className="relative w-6 h-6 rounded-full border-2 border-slate-200 shadow-sm cursor-pointer hover:scale-110 transition-all overflow-hidden flex items-center justify-center bg-slate-50 shrink-0"
                       style={{ borderColor: PRESET_COLORS.includes(activeColor) ? '#e2e8f0' : '#4f46e5' }}
                       title="Custom Color Palette Picker"
                  >
                    <input 
                      type="color" 
                      value={activeColor} 
                      onChange={(e) => onSetActiveColor(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                    <Palette size={14} className="text-slate-500 pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Row 4: Symmetry Mirroring */}
              <div className="flex flex-col gap-1.5 border-t border-slate-100/80 pt-2 w-full">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">Symmetry Mirror</span>
                  <span className="text-[8px] font-mono font-bold uppercase text-indigo-500 bg-indigo-50 px-1 py-0.5 rounded">
                    {mirrorMode === 'none' ? 'Disabled' : mirrorMode === 'x' ? 'X-Axis' : mirrorMode === 'y' ? 'Y-Axis' : 'X & Y'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1 p-0.5 bg-slate-100/50 rounded-xl border border-slate-200/20 w-full">
                  <button
                    onClick={() => onChangeMirrorMode('none')}
                    className={`py-1 text-[9px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 ${
                      mirrorMode === 'none'
                        ? 'bg-white text-slate-700 shadow-sm border border-slate-200/50'
                        : 'text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    <span>❌</span>
                    <span>None</span>
                  </button>
                  <button
                    onClick={() => onChangeMirrorMode('x')}
                    className={`py-1 text-[9px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 ${
                      mirrorMode === 'x'
                        ? 'bg-white text-indigo-600 shadow-sm border border-indigo-200/50'
                        : 'text-slate-400 hover:text-indigo-600'
                    }`}
                    title="Mirror across X-axis (left-right)"
                  >
                    <span>↔️</span>
                    <span>X-Axis</span>
                  </button>
                  <button
                    onClick={() => onChangeMirrorMode('y')}
                    className={`py-1 text-[9px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 ${
                      mirrorMode === 'y'
                        ? 'bg-white text-indigo-600 shadow-sm border border-indigo-200/50'
                        : 'text-slate-400 hover:text-indigo-600'
                    }`}
                    title="Mirror across Y-axis (top-bottom)"
                  >
                    <span>↕️</span>
                    <span>Y-Axis</span>
                  </button>
                  <button
                    onClick={() => onChangeMirrorMode('xy')}
                    className={`py-1 text-[9px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 ${
                      mirrorMode === 'xy'
                        ? 'bg-white text-indigo-600 shadow-sm border border-indigo-200/50'
                        : 'text-slate-400 hover:text-indigo-600'
                    }`}
                    title="Quad mirror across both X and Y axes"
                  >
                    <span>🔄</span>
                    <span>X & Y</span>
                  </button>
                </div>
              </div>

              {/* Row 5: Random Rotation */}
              <div className="flex flex-col gap-1.5 border-t border-slate-100/80 pt-2 w-full">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">Organic Rotation</span>
                  <span className={`text-[8px] font-mono font-bold uppercase px-1 py-0.5 rounded ${
                    randomRotationEnabled ? 'text-emerald-500 bg-emerald-50' : 'text-slate-400 bg-slate-100/50'
                  }`}>
                    {randomRotationEnabled ? 'Enabled' : 'Disabled'}
                  </span>
                </div>
                <button
                  onClick={onToggleRandomRotation}
                  className={`w-full py-1 text-[9px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 border ${
                    randomRotationEnabled
                      ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'
                      : 'bg-slate-100/50 text-slate-500 border-slate-200/20 hover:bg-slate-200/30'
                  }`}
                  title="Apply slight random rotation for a messy or organic handcrafted look"
                >
                  <span>🎲</span>
                  <span>{randomRotationEnabled ? 'Disable Random Rotation' : 'Enable Random Rotation'}</span>
                </button>
              </div>

              {/* Row 6: Emissive Breathing Pulse */}
              {surfaceTexture === 'emissive' && (
                <div className="flex flex-col gap-1.5 border-t border-slate-100/80 pt-2 w-full animate-in fade-in duration-200">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] font-extrabold text-emerald-600 uppercase tracking-wider">Breathing Pulse</span>
                    <span className={`text-[8px] font-mono font-bold uppercase px-1 py-0.5 rounded ${
                      emissivePulseEnabled ? 'text-emerald-500 bg-emerald-50' : 'text-slate-400 bg-slate-100/50'
                    }`}>
                      {emissivePulseEnabled ? 'Enabled' : 'Disabled'}
                    </span>
                  </div>
                  <button
                    onClick={onToggleEmissivePulse}
                    className={`w-full py-1 text-[9px] font-bold rounded-lg transition-all flex items-center justify-center gap-1.5 border ${
                      emissivePulseEnabled
                        ? 'bg-emerald-500 text-white border-emerald-600'
                        : 'bg-slate-100/50 text-slate-500 border-slate-200/20 hover:bg-slate-200/30'
                    }`}
                    title="Smoothly fade light intensity in and out to mimic a breathing organic model"
                  >
                    <span>🌬️</span>
                    <span>{emissivePulseEnabled ? 'Disable Breathing Pulse' : 'Enable Breathing Pulse'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* --- Side Panel (Statistics) --- */}
      <AnimatePresence>
        {isStatsOpen && (
          <motion.div
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="absolute right-4 top-20 bottom-24 w-80 bg-white/95 backdrop-blur-md border border-slate-200/80 shadow-2xl rounded-3xl z-40 pointer-events-auto select-none overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2">
                <BarChart3 size={20} className="text-indigo-600" />
                <h2 className="font-extrabold text-slate-800 tracking-tight text-sm uppercase">Model Analysis</h2>
              </div>
              <button
                onClick={() => setIsStatsOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors"
                title="Close panel"
              >
                <ChevronUp size={16} className="rotate-90" />
              </button>
            </div>

            {/* Content Scroll Container */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
              
              {modelStats ? (
                <>
                  {/* Build Specs Card */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Overview</div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-indigo-50/40 border border-indigo-100/40 p-3 rounded-2xl flex flex-col">
                        <span className="text-[9px] text-indigo-500 font-bold uppercase tracking-wider">Total Blocks</span>
                        <span className="text-xl font-black text-indigo-900 font-mono mt-0.5">{modelStats.totalCount}</span>
                      </div>
                      <div className="bg-slate-50 border border-slate-100 p-3 rounded-2xl flex flex-col">
                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider">Unique Colors</span>
                        <span className="text-xl font-black text-slate-800 font-mono mt-0.5">
                          {Object.keys(modelStats.colorCounts).length}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bounding Box Dimensions */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">3D Bounds (Voxels)</div>
                    <div className="bg-slate-50/60 border border-slate-100 p-3.5 rounded-2xl space-y-3">
                      <div className="grid grid-cols-3 gap-2 text-center">
                        <div className="bg-white/80 p-2 rounded-xl border border-slate-100">
                          <div className="text-[9px] text-rose-500 font-extrabold uppercase">Width (X)</div>
                          <div className="text-base font-black text-slate-800 font-mono mt-0.5">{modelStats.bounds.width}</div>
                        </div>
                        <div className="bg-white/80 p-2 rounded-xl border border-slate-100">
                          <div className="text-[9px] text-emerald-500 font-extrabold uppercase">Height (Y)</div>
                          <div className="text-base font-black text-slate-800 font-mono mt-0.5">{modelStats.bounds.height}</div>
                        </div>
                        <div className="bg-white/80 p-2 rounded-xl border border-slate-100">
                          <div className="text-[9px] text-blue-500 font-extrabold uppercase">Depth (Z)</div>
                          <div className="text-base font-black text-slate-800 font-mono mt-0.5">{modelStats.bounds.depth}</div>
                        </div>
                      </div>

                      {/* Dimension Comparison Visualizer */}
                      <div className="space-y-1.5 pt-1">
                        {/* Width bar */}
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-bold text-rose-500 w-8">X-W</span>
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-rose-500 rounded-full" 
                              style={{ width: `${Math.max(15, Math.min(100, (modelStats.bounds.width / 32) * 100))}%` }} 
                            />
                          </div>
                        </div>
                        {/* Height bar */}
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-bold text-emerald-500 w-8">Y-H</span>
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-emerald-500 rounded-full" 
                              style={{ width: `${Math.max(15, Math.min(100, (modelStats.bounds.height / 32) * 100))}%` }} 
                            />
                          </div>
                        </div>
                        {/* Depth bar */}
                        <div className="flex items-center gap-2">
                          <span className="text-[9px] font-bold text-blue-500 w-8">Z-D</span>
                          <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-blue-500 rounded-full" 
                              style={{ width: `${Math.max(15, Math.min(100, (modelStats.bounds.depth / 32) * 100))}%` }} 
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Estimates Card */}
                  <div className="space-y-2">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Estimates</div>
                    <div className="bg-indigo-50/30 border border-indigo-100/50 rounded-2xl p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="bg-indigo-100 text-indigo-600 p-2 rounded-xl">
                          <Clock size={16} strokeWidth={2.5} />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[9px] text-indigo-500 font-bold uppercase tracking-wider">Physical Build Time</span>
                          <span className="text-xs font-extrabold text-indigo-900 mt-0.5">
                            {(() => {
                              const totalSeconds = modelStats.totalCount * 12;
                              if (totalSeconds < 60) return `${totalSeconds}s`;
                              const mins = Math.floor(totalSeconds / 60);
                              const secs = totalSeconds % 60;
                              if (mins < 60) return `${mins}m ${secs}s`;
                              const hrs = Math.floor(mins / 60);
                              const remainingMins = mins % 60;
                              return `${hrs}h ${remainingMins}m`;
                            })()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="bg-purple-100 text-purple-600 p-2 rounded-xl">
                          <Scale size={16} strokeWidth={2.5} />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-[9px] text-purple-500 font-bold uppercase tracking-wider">Estimated Toy Weight</span>
                          <span className="text-xs font-extrabold text-purple-900 mt-0.5">
                            {(modelStats.totalCount * 1.5).toFixed(1)}g <span className="text-[10px] font-normal text-slate-500">(ABS bricks)</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Color Palette Distribution */}
                  <div className="space-y-2 flex-1 flex flex-col">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Color Distribution</div>
                    <div className="border border-slate-100 rounded-2xl divide-y divide-slate-100 overflow-hidden bg-white shadow-sm">
                      {Object.entries(modelStats.colorCounts)
                        .sort((a, b) => b[1] - a[1]) // Sort descending by voxel count
                        .map(([colorHex, count]) => {
                          const percentage = Math.round((count / modelStats.totalCount) * 100);
                          const isCurrentlySelected = activeColor.toLowerCase() === colorHex.toLowerCase();
                          return (
                            <div 
                              key={colorHex} 
                              onClick={() => {
                                onSetActiveColor(colorHex);
                                if (!isPaintMode) onTogglePaintMode();
                              }}
                              className={`px-3.5 py-2.5 flex items-center gap-3 hover:bg-slate-50/80 cursor-pointer group transition-colors relative ${
                                isCurrentlySelected ? 'bg-indigo-50/20' : ''
                              }`}
                              title="Click to select color and enter Paint Mode"
                            >
                              <div 
                                className="w-5 h-5 rounded-full border border-slate-200/80 shadow-sm relative shrink-0" 
                                style={{ backgroundColor: colorHex }}
                              >
                                {isCurrentlySelected && (
                                  <span className="absolute inset-0 m-auto w-1 h-1 bg-white rounded-full" />
                                )}
                              </div>
                              <div className="flex-1 space-y-1">
                                <div className="flex items-center justify-between text-xs font-extrabold text-slate-700">
                                  <span className="font-mono text-[10px] text-slate-400 group-hover:text-indigo-600 transition-colors">
                                    {colorHex}
                                  </span>
                                  <span className="font-mono text-[11px] text-slate-600">
                                    {count} blocks <span className="text-[9px] font-normal text-slate-400">({percentage}%)</span>
                                  </span>
                                </div>
                                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                  <div 
                                    className="h-full rounded-full transition-all duration-500" 
                                    style={{ backgroundColor: colorHex, width: `${percentage}%` }} 
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-2">
                  <BarChart3 size={32} className="text-slate-300 animate-pulse" />
                  <span className="text-xs font-bold">No active model loaded</span>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cinematic Mode Overlays */}
      <AnimatePresence>
        {isCinematicMode && (
          <div className="absolute inset-0 pointer-events-none z-50 overflow-hidden flex flex-col justify-between">
            {/* Top Cinematic Black Bar / Letterbox */}
            <motion.div
              initial={{ y: -100 }}
              animate={{ y: 0 }}
              exit={{ y: -100 }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="w-full h-[8vh] bg-neutral-950 border-b border-neutral-800/40 relative flex items-center px-8 justify-between"
            >
              {/* Subtle Rec Badge */}
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping absolute" />
                <span className="w-2.5 h-2.5 rounded-full bg-red-500 relative" />
                <span className="font-mono text-[10px] tracking-widest text-neutral-400 uppercase font-black">REC • ORBIT</span>
              </div>
              <div className="font-sans text-[10px] tracking-widest text-neutral-400 font-extrabold uppercase">
                Aqenix Toy Cinematic Camera
              </div>
              <div className="font-mono text-[10px] tracking-widest text-neutral-400 uppercase">
                SHUTTER: AUTO
              </div>
            </motion.div>

            {/* Middle Vignette Layer */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.2 }}
              className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_40%,rgba(0,0,0,0.45)_100%)] pointer-events-none"
            />

            {/* Bottom Cinematic Black Bar / Letterbox */}
            <motion.div
              initial={{ y: 100 }}
              animate={{ y: 0 }}
              exit={{ y: 100 }}
              transition={{ duration: 0.8, ease: "easeInOut" }}
              className="w-full h-[8vh] bg-neutral-950 border-t border-neutral-800/40 flex items-center justify-center px-8 relative"
            >
              <button
                onClick={onToggleCinematicMode}
                className="pointer-events-auto bg-neutral-850 hover:bg-red-600/95 text-neutral-200 hover:text-white px-5 py-2.5 rounded-xl border border-neutral-700 hover:border-red-500 text-xs font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95 shadow-lg flex items-center gap-2"
                title="Exit Cinematic Mode"
              >
                <Minimize2 size={13} strokeWidth={3} />
                <span>Exit Cinematic Mode</span>
              </button>
              
              <div className="absolute right-8 hidden md:block text-[9px] font-bold text-neutral-500 tracking-wider">
                DRAG OR CLICK CANVAS TO MANUALLY TAKE OVER
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

// --- Components ---

interface TactileButtonProps {
  onClick: () => void;
  disabled?: boolean;
  icon: React.ReactNode;
  label: string;
  color: 'slate' | 'rose' | 'sky' | 'emerald' | 'amber' | 'indigo';
  compact?: boolean;
}

const TactileButton: React.FC<TactileButtonProps> = ({ onClick, disabled, icon, label, color, compact }) => {
  const colorStyles = {
    slate:   'bg-slate-200 text-slate-600 shadow-slate-300 hover:bg-slate-300',
    rose:    'bg-rose-500 text-white shadow-rose-700 hover:bg-rose-600',
    sky:     'bg-sky-500 text-white shadow-sky-700 hover:bg-sky-600',
    emerald: 'bg-emerald-500 text-white shadow-emerald-700 hover:bg-emerald-600',
    amber:   'bg-amber-400 text-amber-900 shadow-amber-600 hover:bg-amber-500',
    indigo:  'bg-indigo-500 text-white shadow-indigo-700 hover:bg-indigo-600',
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        group relative flex items-center justify-center gap-2 rounded-xl font-bold text-sm transition-all duration-100
        border-b-[4px] active:border-b-0 active:translate-y-[4px]
        ${compact ? 'p-2.5' : 'px-4 py-3'}
        ${disabled 
          ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-not-allowed shadow-none' 
          : `${colorStyles[color]} border-black/20 shadow-lg`}
      `}
    >
      {icon}
      {!compact && <span>{label}</span>}
    </button>
  );
};

const BigActionButton: React.FC<{onClick: () => void, icon: React.ReactNode, label: string, color: 'rose' | 'orange' | 'indigo'}> = ({ onClick, icon, label, color }) => {
    const bgStyles = {
        rose: 'bg-rose-500 hover:bg-rose-600 border-rose-800 shadow-rose-900/30',
        orange: 'bg-orange-500 hover:bg-orange-600 border-orange-800 shadow-orange-900/30',
        indigo: 'bg-indigo-500 hover:bg-indigo-600 border-indigo-800 shadow-indigo-900/30'
    };
    return (
        <button 
            onClick={onClick}
            className={`group relative flex flex-col items-center justify-center w-32 h-32 rounded-3xl text-white shadow-xl border-b-[8px] active:border-b-0 active:translate-y-[8px] transition-all duration-150 ${bgStyles[color]}`}
        >
            <div className="mb-2">{icon}</div>
            <div className="text-sm font-black tracking-wider">{label}</div>
        </button>
    )
}

// --- Dropdown Components ---

interface DropdownProps {
    icon: React.ReactNode;
    label: string;
    children: React.ReactNode;
    color: 'indigo' | 'emerald';
    direction?: 'up' | 'down';
    big?: boolean;
    width?: string;
}

const DropdownMenu: React.FC<DropdownProps> = ({ icon, label, children, color, direction = 'down', big, width = 'w-56' }) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const bgClass = color === 'indigo' ? 'bg-indigo-500 hover:bg-indigo-600 border-indigo-800' : 'bg-emerald-500 hover:bg-emerald-600 border-emerald-800';

    return (
        <div className="relative" ref={menuRef}>
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className={`
                    flex items-center gap-2 font-bold text-white shadow-lg rounded-2xl transition-all active:scale-95
                    ${bgClass}
                    ${big ? 'px-8 py-4 text-lg border-b-[6px] active:border-b-0 active:translate-y-[6px]' : 'px-4 py-3 text-sm border-b-[4px] active:border-b-0 active:translate-y-[4px]'}
                `}
            >
                {icon}
                {label}
                <ChevronUp size={16} className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''} ${direction === 'down' ? 'rotate-180' : ''}`} />
            </button>

            {isOpen && (
                <div className={`
                    absolute left-0 ${direction === 'up' ? 'bottom-full mb-3' : 'top-full mt-3'} 
                    ${width} max-h-[60vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border-2 border-slate-100 p-2 flex flex-col gap-1 animate-in fade-in zoom-in duration-200 z-50
                `}>
                    {children}
                </div>
            )}
        </div>
    )
}

const DropdownItem: React.FC<{ onClick: () => void, icon: React.ReactNode, label: string, highlight?: boolean, truncate?: boolean }> = ({ onClick, icon, label, highlight, truncate }) => {
    return (
        <button 
            onClick={onClick}
            className={`
                w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-bold transition-colors text-left
                ${highlight 
                    ? 'bg-gradient-to-r from-sky-50 to-blue-50 text-sky-600 hover:from-sky-100 hover:to-blue-100' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}
            `}
        >
            <div className="shrink-0">{icon}</div>
            <span className={truncate ? "truncate w-full" : ""}>{label}</span>
        </button>
    )
}
