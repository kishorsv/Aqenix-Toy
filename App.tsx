/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/


import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { VoxelEngine } from './services/VoxelEngine';
import { UIOverlay } from './components/UIOverlay';
import { JsonModal } from './components/JsonModal';
import { PromptModal } from './components/PromptModal';
import { WelcomeScreen } from './components/WelcomeScreen';
import { VoiceAssistant } from './components/VoiceAssistant';
import { MagnifyingLens } from './components/MagnifyingLens';
import { Generators } from './utils/voxelGenerators';
import { AppState, VoxelData, SavedModel } from './types';
import { ambientPlayer } from './services/AmbientPlayer';

const App: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<VoxelEngine | null>(null);
  
  const [appState, setAppState] = useState<AppState>(AppState.STABLE);
  const [voxelCount, setVoxelCount] = useState<number>(0);
  
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [jsonModalMode, setJsonModalMode] = useState<'view' | 'import'>('view');
  
  const [isPromptModalOpen, setIsPromptModalOpen] = useState(false);
  const [promptMode, setPromptMode] = useState<'create' | 'morph'>('create');
  
  const [showWelcome, setShowWelcome] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const [jsonData, setJsonData] = useState('');
  const [isAutoRotate, setIsAutoRotate] = useState(true);
  const [isWindEnabled, setIsWindEnabled] = useState(true);
  const [envMode, setEnvMode] = useState<'light' | 'dark' | 'grid'>('light');
  const [surfaceTexture, setSurfaceTexture] = useState<'matte' | 'glossy' | 'emissive'>('matte');
  const [isPaintMode, setIsPaintMode] = useState(false);
  const [isCinematicMode, setIsCinematicMode] = useState(false);
  const [weatherMode, setWeatherMode] = useState<'none' | 'rain' | 'snow'>('none');
  const [isColorCycleEnabled, setIsColorCycleEnabled] = useState(false);
  const [scrollAction, setScrollAction] = useState<'zoom' | 'color' | 'disabled'>('zoom');
  const [mirrorMode, setMirrorMode] = useState<'none' | 'x' | 'y' | 'xy'>('none');
  const [randomRotationEnabled, setRandomRotationEnabled] = useState(false);
  const [emissivePulseEnabled, setEmissivePulseEnabled] = useState(false);
  const [activeColor, setActiveColor] = useState('#6366f1');
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [soundPreset, setSoundPreset] = useState<'forest' | 'ocean' | 'city'>('forest');
  const [ambientWindIntensity, setAmbientWindIntensity] = useState(0.5);
  const [ambientWaveIntensity, setAmbientWaveIntensity] = useState(0.5);
  const [ambientCityNoiseIntensity, setAmbientCityNoiseIntensity] = useState(0.5);
  const [musicVolume, setMusicVolume] = useState(0.5);
  const [synthWaveform, setSynthWaveform] = useState<'preset' | 'triangle' | 'sine' | 'sawtooth' | 'square'>('preset');
  const [chordDuration, setChordDuration] = useState(7);
  const [enableChords, setEnableChords] = useState(true);
  const [enableAmbience, setEnableAmbience] = useState(true);
  const [enableMelody, setEnableMelody] = useState(true);
  const [canUndo, setCanUndo] = useState(false);
  const [hoveredVoxelCoords, setHoveredVoxelCoords] = useState<{ x: number; y: number; z: number } | null>(null);
  const [ambientIntensity, setAmbientIntensity] = useState<number>(0.7);
  const [lightingMode, setLightingMode] = useState<'soft' | 'neutral' | 'dramatic'>('neutral');
  const [timeOfDay, setTimeOfDayState] = useState<number>(12.0);
  const [currentUser, setCurrentUser] = useState<string | null>("Aqenix Toy");
  const [isVRSupported, setIsVRSupported] = useState(false);
  const [isMagnifierEnabled, setIsMagnifierEnabled] = useState(false);
  const [screenshotPreview, setScreenshotPreview] = useState<{ url: string; filename: string } | null>(null);
  const [showFlash, setShowFlash] = useState(false);
  const [showShutter, setShowShutter] = useState(false);
  const [isCaptured, setIsCaptured] = useState(false);
  const [toasts, setToasts] = useState<{ id: string; message: string; actionText?: string }[]>([]);

  const addToast = (message: string, actionText?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, actionText }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  };

  useEffect(() => {
    const nav = navigator as any;
    if (nav?.xr) {
      nav.xr.isSessionSupported('immersive-vr')
        .then((supported: boolean) => {
          setIsVRSupported(supported);
        })
        .catch((err: any) => {
          console.warn("WebXR support check failed:", err);
        });
    }
  }, []);

  const handleLoginSuccess = (userId: string) => {
    setCurrentUser(userId);
  };

  const handleLogout = () => {
    ambientPlayer.stop();
    setIsMusicPlaying(false);
  };

  // --- State for Custom Models ---
  const [currentBaseModel, setCurrentBaseModel] = useState<string>('Eagle');
  const [customBuilds, setCustomBuilds] = useState<SavedModel[]>([]);
  const [customRebuilds, setCustomRebuilds] = useState<SavedModel[]>([]);

  const [statsVersion, setStatsVersion] = useState(0);
  const [modelStats, setModelStats] = useState<{
    colorCounts: Record<string, number>;
    bounds: { width: number; height: number; depth: number };
    totalCount: number;
  } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Initialize Engine
    const engine = new VoxelEngine(
      containerRef.current,
      (newState) => setAppState(newState),
      (count) => setVoxelCount(count)
    );

    engine.setSurfaceTexture(surfaceTexture);
    engine.setSoundPreset(soundPreset);
    engine.setWindIntensityValue(ambientWindIntensity);
    engine.setScrollAction(scrollAction);
    engine.setMirrorMode(mirrorMode);
    engine.setRandomRotationEnabled(randomRotationEnabled);
    engine.setEmissivePulseEnabled(emissivePulseEnabled);

    engineRef.current = engine;
    
    // Wire stats triggers
    engine.onModelChange = () => {
      setStatsVersion(v => v + 1);
    };

    engine.onMirrorModeChange = (mode) => {
      setMirrorMode(mode);
    };

    engine.onRandomRotationChange = (enabled) => {
      setRandomRotationEnabled(enabled);
    };

    engine.onEmissivePulseChange = (enabled) => {
      setEmissivePulseEnabled(enabled);
    };

    engine.onHoverVoxel = (coords) => {
      setHoveredVoxelCoords(coords);
    };

    engine.onCinematicChange = (active) => {
      setIsCinematicMode(active);
    };

    engine.onWeatherChange = (mode) => {
      setWeatherMode(mode);
    };

    engine.onColorCycleChange = (enabled) => {
      setIsColorCycleEnabled(enabled);
    };

    engine.onCycleColor = (direction) => {
      setActiveColor((prevColor) => {
        const SCROLL_COLORS = [
          '#4A3728', '#654321', '#F0F0F0', '#FFD700', '#111111',
          '#3B2F2F', '#228B22', '#FF69B4', '#FF8C00', '#DF2020',
          '#1E90FF', '#808080', '#6366f1'
        ];
        const curIndex = SCROLL_COLORS.findIndex(c => c.toLowerCase() === prevColor.toLowerCase());
        let nextIndex = 0;
        if (curIndex === -1) {
          nextIndex = 0;
        } else if (direction === 'forward') {
          nextIndex = (curIndex + 1) % SCROLL_COLORS.length;
        } else {
          nextIndex = (curIndex - 1 + SCROLL_COLORS.length) % SCROLL_COLORS.length;
        }
        const nextColor = SCROLL_COLORS[nextIndex];
        if (engineRef.current) {
          engineRef.current.activeColor = nextColor;
        }
        addToast(`🌈 Color Switched: ${nextColor}`, 'Scroll');
        return nextColor;
      });
    };

    // Auto-Save Restore Logic
    const savedVoxelsStr = localStorage.getItem('voxel_toy_box_saved_voxels');
    const savedModelName = localStorage.getItem('voxel_toy_box_saved_model_name');
    
    if (savedVoxelsStr && savedModelName) {
      try {
        const parsed = JSON.parse(savedVoxelsStr);
        if (Array.isArray(parsed) && parsed.length > 0) {
          engine.loadInitialModel(parsed);
          setCurrentBaseModel(savedModelName);
        } else {
          engine.loadInitialModel(Generators.Eagle());
        }
      } catch (e) {
        console.error("Failed to restore saved auto-save", e);
        engine.loadInitialModel(Generators.Eagle());
      }
    } else {
      engine.loadInitialModel(Generators.Eagle());
    }

    // Load custom creations on mount
    const savedBuildsStr = localStorage.getItem('voxel_toy_box_saved_custom_builds');
    if (savedBuildsStr) {
      try {
        const parsed = JSON.parse(savedBuildsStr);
        if (Array.isArray(parsed)) setCustomBuilds(parsed);
      } catch (e) {}
    }

    const savedRebuildsStr = localStorage.getItem('voxel_toy_box_saved_custom_rebuilds');
    if (savedRebuildsStr) {
      try {
        const parsed = JSON.parse(savedRebuildsStr);
        if (Array.isArray(parsed)) setCustomRebuilds(parsed);
      } catch (e) {}
    }

    // Resize Listener
    const handleResize = () => engine.handleResize();
    window.addEventListener('resize', handleResize);

    // Welcome screen is now a fully interactive features showcase.
    // It will remain visible until the user closes it manually.

    return () => {
      window.removeEventListener('resize', handleResize);
      engine.cleanup();
    };
  }, []);

  // Auto-Save Effect: save active sculpture periodically (every 5 seconds)
  useEffect(() => {
    const saveInterval = setInterval(() => {
      if (engineRef.current && appState === AppState.STABLE) {
        const voxels = engineRef.current.getVoxels();
        if (voxels.length > 0) {
          const voxelData: VoxelData[] = voxels.map(v => ({
            x: v.x,
            y: v.y,
            z: v.z,
            color: parseInt(v.color.getHexString(), 16),
            part: v.part
          }));
          localStorage.setItem('voxel_toy_box_saved_voxels', JSON.stringify(voxelData));
          localStorage.setItem('voxel_toy_box_saved_model_name', currentBaseModel);
        }
      }
    }, 5000);

    return () => clearInterval(saveInterval);
  }, [appState, currentBaseModel]);

  // Keep custom creations in sync with localStorage
  useEffect(() => {
    if (customBuilds.length > 0) {
      localStorage.setItem('voxel_toy_box_saved_custom_builds', JSON.stringify(customBuilds));
    }
  }, [customBuilds]);

  useEffect(() => {
    if (customRebuilds.length > 0) {
      localStorage.setItem('voxel_toy_box_saved_custom_rebuilds', JSON.stringify(customRebuilds));
    }
  }, [customRebuilds]);

  // Synchronize canUndo state
  useEffect(() => {
    if (engineRef.current) {
      setCanUndo(engineRef.current.canUndo());
    }
  }, [statsVersion, appState]);

  // Cleanup music player on unmount
  useEffect(() => {
    return () => {
      ambientPlayer.stop();
    };
  }, []);

  // Keyboard Event Listeners for Quick Actions (Space, Z, C, E, G, W)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Do not trigger shortcuts when user is typing in form/text input fields
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.hasAttribute('contenteditable')
      ) {
        return;
      }

      const key = e.key.toLowerCase();

      if (e.code === 'Space' || key === ' ') {
        e.preventDefault();
        const nextState = !isAutoRotate;
        handleToggleRotation();
        addToast(nextState ? '▶️ Camera Auto-Orbit enabled' : '⏸️ Camera Auto-Orbit paused', '[Space]');
      } else if (key === 'z') {
        e.preventDefault();
        handleUndo();
        addToast('↩️ Voxel action reverted', '[Z]');
      } else if (key === 'c') {
        e.preventDefault();
        handleClear();
        addToast('🧹 Model cleared completely', '[C]');
      } else if (key === 'e') {
        e.preventDefault();
        handleExplode();
        addToast('💥 Voxel model exploded!', '[E]');
      } else if (key === 'g') {
        e.preventDefault();
        handleApplyGravity();
        addToast('⚖️ High-impact gravity applied!', '[G]');
      } else if (key === 'w') {
        e.preventDefault();
        const nextState = !isWindEnabled;
        handleToggleWind();
        addToast(nextState ? '🌬️ Ambient wind streaks activated' : '🍃 Wind streaks deactivated', '[W]');
      } else if (key === 'h') {
        e.preventDefault();
        handleToggleColorCycle();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAutoRotate, isWindEnabled, isColorCycleEnabled]);

  const handleToggleMusic = (forceState?: boolean) => {
    const shouldPlay = forceState !== undefined ? forceState : !isMusicPlaying;
    if (!shouldPlay) {
      ambientPlayer.stop();
      setIsMusicPlaying(false);
    } else {
      ambientPlayer.start();
      setIsMusicPlaying(true);
    }
  };

  const handleSelectSoundPreset = (preset: 'forest' | 'ocean' | 'city') => {
    setSoundPreset(preset);
    ambientPlayer.setPreset(preset);
    if (engineRef.current) {
      engineRef.current.setSoundPreset(preset);
    }
  };

  const handleAmbientWindIntensityChange = (val: number) => {
    setAmbientWindIntensity(val);
    ambientPlayer.setWindIntensity(val);
    if (engineRef.current) {
      engineRef.current.setWindIntensityValue(val);
    }
  };

  const handleAmbientWaveIntensityChange = (val: number) => {
    setAmbientWaveIntensity(val);
    ambientPlayer.setWaveIntensity(val);
  };

  const handleAmbientCityNoiseIntensityChange = (val: number) => {
    setAmbientCityNoiseIntensity(val);
    ambientPlayer.setCityNoiseIntensity(val);
  };

  const handleMusicVolumeChange = (vol: number) => {
    ambientPlayer.setVolume(vol);
    setMusicVolume(vol);
  };

  const handleSynthWaveformChange = (waveform: 'preset' | 'triangle' | 'sine' | 'sawtooth' | 'square') => {
    ambientPlayer.setCustomWaveform(waveform);
    setSynthWaveform(waveform);
  };

  const handleChordDurationChange = (duration: number) => {
    ambientPlayer.setChordDuration(duration);
    setChordDuration(duration);
  };

  const handleToggleChords = () => {
    const nextVal = !enableChords;
    ambientPlayer.setEnableChords(nextVal);
    setEnableChords(nextVal);
  };

  const handleToggleAmbience = () => {
    const nextVal = !enableAmbience;
    ambientPlayer.setEnableAmbience(nextVal);
    setEnableAmbience(nextVal);
  };

  const handleToggleMelody = () => {
    const nextVal = !enableMelody;
    ambientPlayer.setEnableMelody(nextVal);
    setEnableMelody(nextVal);
  };

  const handleApplyGravity = () => {
    engineRef.current?.applyGravity();
  };

  const handleUndo = () => {
    engineRef.current?.undo();
  };

  const handleClear = () => {
    engineRef.current?.clearModel();
  };

  // Compute live statistics on stable updates
  useEffect(() => {
    if (!engineRef.current) return;
    
    // Only update stats when the appState is STABLE
    if (appState === AppState.STABLE) {
      const voxels = engineRef.current.getVoxels();
      if (voxels.length > 0) {
        let minX = Infinity, maxX = -Infinity;
        let minY = Infinity, maxY = -Infinity;
        let minZ = Infinity, maxZ = -Infinity;

        const colorCounts: Record<string, number> = {};

        voxels.forEach(v => {
          const hex = '#' + v.color.getHexString().toUpperCase();
          colorCounts[hex] = (colorCounts[hex] || 0) + 1;

          if (v.x < minX) minX = v.x;
          if (v.x > maxX) maxX = v.x;
          if (v.y < minY) minY = v.y;
          if (v.y > maxY) maxY = v.y;
          if (v.z < minZ) minZ = v.z;
          if (v.z > maxZ) maxZ = v.z;
        });

        const width = maxX >= minX ? Math.round(maxX - minX + 1) : 0;
        const height = maxY >= minY ? Math.round(maxY - minY + 1) : 0;
        const depth = maxZ >= minZ ? Math.round(maxZ - minZ + 1) : 0;

        setModelStats({
          colorCounts,
          bounds: { width, height, depth },
          totalCount: voxels.length,
        });
      }
    }
  }, [statsVersion, appState]);

  const handleDismantle = () => {
    engineRef.current?.dismantle();
  };

  const handleExplode = () => {
    engineRef.current?.explode();
  };

  const handleNewScene = (type: string) => {
    const generator = (Generators as any)[type];
    if (generator && engineRef.current) {
      engineRef.current.loadInitialModel(generator());
      setCurrentBaseModel(type);
    }
  };

  const handleSelectCustomBuild = (model: SavedModel) => {
      if (engineRef.current) {
          engineRef.current.loadInitialModel(model.data);
          setCurrentBaseModel(model.name);
      }
  };

  const handleRebuild = (type: string) => {
    const generator = (Generators as any)[type];
    if (generator && engineRef.current) {
      engineRef.current.rebuild(generator());
    }
  };

  const handleSelectCustomRebuild = (model: SavedModel) => {
      if (engineRef.current) {
          engineRef.current.rebuild(model.data);
      }
  };

  const handleShowJson = () => {
    if (engineRef.current) {
      setJsonData(engineRef.current.getJsonData());
      setJsonModalMode('view');
      setIsJsonModalOpen(true);
    }
  };

  const handleDownloadJson = () => {
    if (engineRef.current) {
      const dataStr = engineRef.current.getJsonData();
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      const fileName = `${currentBaseModel.toLowerCase().replace(/[^a-z0-9]/g, '_')}_voxel_scene.json`;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  const handleImportClick = () => {
      setJsonModalMode('import');
      setIsJsonModalOpen(true);
  };

  const handleJsonImport = (jsonStr: string) => {
      try {
          const rawData = JSON.parse(jsonStr);
          if (!Array.isArray(rawData)) throw new Error("JSON must be an array");

          const voxelData: VoxelData[] = rawData.map((v: any) => {
              let colorVal = v.c || v.color;
              let colorInt = 0xCCCCCC;

              if (typeof colorVal === 'string') {
                  if (colorVal.startsWith('#')) colorVal = colorVal.substring(1);
                  colorInt = parseInt(colorVal, 16);
              } else if (typeof colorVal === 'number') {
                  colorInt = colorVal;
              }

              return {
                  x: Number(v.x) || 0,
                  y: Number(v.y) || 0,
                  z: Number(v.z) || 0,
                  color: isNaN(colorInt) ? 0xCCCCCC : colorInt
              };
          });
          
          if (engineRef.current) {
              engineRef.current.loadInitialModel(voxelData);
              setCurrentBaseModel('Imported Build');
          }
      } catch (e) {
          console.error("Failed to import JSON", e);
          alert("Failed to import JSON. Please ensure the format is correct.");
      }
  };

  const openPrompt = (mode: 'create' | 'morph') => {
      setPromptMode(mode);
      setIsPromptModalOpen(true);
  }
  
  const handleToggleRotation = (forceState?: boolean) => {
      const newState = forceState !== undefined ? forceState : !isAutoRotate;
      setIsAutoRotate(newState);
      if (engineRef.current) {
          engineRef.current.setAutoRotate(newState);
      }
  }

  const handleToggleCinematicMode = () => {
      const nextVal = !isCinematicMode;
      setIsCinematicMode(nextVal);
      if (engineRef.current) {
          engineRef.current.setCinematicMode(nextVal);
      }
  };

  const handleSetWeatherMode = (mode: 'none' | 'rain' | 'snow') => {
      setWeatherMode(mode);
      if (engineRef.current) {
          engineRef.current.setWeatherMode(mode);
      }
  };

  const handleToggleColorCycle = (forceState?: boolean) => {
      const nextVal = forceState !== undefined ? forceState : !isColorCycleEnabled;
      setIsColorCycleEnabled(nextVal);
      if (engineRef.current) {
          engineRef.current.setColorCycleEnabled(nextVal);
      }
      addToast(nextVal ? '🌈 Color spectrum cycle activated' : '🎨 Original colors restored', 'Cycle');
  };

  const handleSetScrollAction = (action: 'zoom' | 'color' | 'disabled') => {
      setScrollAction(action);
      if (engineRef.current) {
          engineRef.current.setScrollAction(action);
      }
      const labels = {
        zoom: '🔍 Zoom Camera',
        color: '🎨 Cycle Paint Colors',
        disabled: '🔒 Scroll Zoom Disabled'
      };
      addToast(`Scroll action set to: ${labels[action]}`, 'Scroll Config');
  };

  const handleSetMirrorMode = (mode: 'none' | 'x' | 'y' | 'xy') => {
      setMirrorMode(mode);
      if (engineRef.current) {
          engineRef.current.setMirrorMode(mode);
      }
      const labels = {
        none: '❌ Mirror Mode Disabled',
        x: '↔️ Symmetric Mirroring (X-Axis)',
        y: '↕️ Symmetric Mirroring (Y-Axis)',
        xy: '🔄 Quad Symmetric Mirroring (X & Y)'
      };
      addToast(labels[mode], 'Mirror Mode');
  };

  const handleToggleRandomRotation = () => {
      const nextVal = !randomRotationEnabled;
      setRandomRotationEnabled(nextVal);
      if (engineRef.current) {
          engineRef.current.setRandomRotationEnabled(nextVal);
      }
      addToast(nextVal ? '🎲 Random voxel rotations enabled' : '📏 Voxel rotations aligned', 'Build Options');
  };

  const handleToggleEmissivePulse = () => {
      const nextVal = !emissivePulseEnabled;
      setEmissivePulseEnabled(nextVal);
      if (engineRef.current) {
          engineRef.current.setEmissivePulseEnabled(nextVal);
      }
      addToast(nextVal ? '💡 Emissive pulse effect enabled' : '💡 Emissive pulse effect disabled', 'Lighting / Material');
  };

  const handleZoomIn = () => {
    engineRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    engineRef.current?.zoomOut();
  };

  const handleResetCamera = () => {
    engineRef.current?.resetCamera();
  };

  const handleCenterView = () => {
    engineRef.current?.centerView();
  };

  const handleEnterVR = async () => {
    if (engineRef.current) {
      try {
        await engineRef.current.enterVR();
      } catch (err: any) {
        console.error("Could not enter VR:", err);
      }
    }
  };

  const handleSetSurfaceTexture = (texture: 'matte' | 'glossy' | 'emissive') => {
    setSurfaceTexture(texture);
    engineRef.current?.setSurfaceTexture(texture);
  };

  const triggerCaptureFeedback = (dataUrl: string, filename: string) => {
    setScreenshotPreview({ url: dataUrl, filename });
    setShowFlash(true);
    setShowShutter(true);
    setIsCaptured(true);
    setTimeout(() => {
      setIsCaptured(false);
    }, 150);
  };

  useEffect(() => {
    if (screenshotPreview) {
      const timer = setTimeout(() => {
        setScreenshotPreview(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [screenshotPreview]);

  const handleScreenshot = () => {
    if (engineRef.current) {
      const dataUrl = engineRef.current.takeScreenshot();
      if (dataUrl) {
        const filename = `${currentBaseModel.toLowerCase()}_voxel_art_${Date.now()}.png`;
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        link.click();
        triggerCaptureFeedback(dataUrl, filename);
      }
    }
  };

  const handleExportHighRes = (width: number, height: number, formatName: string) => {
    if (engineRef.current) {
      const dataUrl = engineRef.current.exportHighResTransparent(width, height);
      if (dataUrl) {
        const safeName = currentBaseModel.toLowerCase().replace(/\s+/g, '_');
        const filename = `${safeName}_${formatName}_transparent_${Date.now()}.png`;
        const link = document.createElement('a');
        link.download = filename;
        link.href = dataUrl;
        link.click();
        triggerCaptureFeedback(dataUrl, filename);
      }
    }
  };

  const handleToggleEnvironment = () => {
    let nextEnv: 'light' | 'dark' | 'grid' = 'light';
    if (envMode === 'light') nextEnv = 'dark';
    else if (envMode === 'dark') nextEnv = 'grid';
    setEnvMode(nextEnv);
    if (engineRef.current) {
      engineRef.current.setEnvironment(nextEnv);
    }
  };

  const handleToggleWind = () => {
    if (engineRef.current) {
      const nextVal = !isWindEnabled;
      engineRef.current.setWindEnabled(nextVal);
      setIsWindEnabled(nextVal);
    }
  };

  const handleSetAmbientIntensity = (intensity: number) => {
    setAmbientIntensity(intensity);
    if (engineRef.current) {
      engineRef.current.setAmbientIntensity(intensity);
    }
  };

  const handleSetLightingMode = (mode: 'soft' | 'neutral' | 'dramatic') => {
    setLightingMode(mode);
    if (engineRef.current) {
      engineRef.current.setLightingMode(mode);
      setAmbientIntensity(engineRef.current.getAmbientIntensity());
    }
  };

  const handleSetTimeOfDay = (time: number) => {
    setTimeOfDayState(time);
    if (engineRef.current) {
      engineRef.current.setTimeOfDay(time);
      setAmbientIntensity(engineRef.current.getAmbientIntensity());
    }
  };

  const handleTogglePaintMode = () => {
    const nextPaintMode = !isPaintMode;
    setIsPaintMode(nextPaintMode);
    if (engineRef.current) {
      engineRef.current.isPaintMode = nextPaintMode;
      // Disable auto-rotation when user enters paint mode for best UX
      if (nextPaintMode) {
        setIsAutoRotate(false);
        engineRef.current.setAutoRotate(false);
      }
    }
  };

  const handleSetActiveColor = (color: string) => {
    setActiveColor(color);
    if (engineRef.current) {
      engineRef.current.activeColor = color;
    }
  };

  const handlePromptSubmit = async (prompt: string) => {
    setIsGenerating(true);
    // Close modal immediately so we can show the main loading indicator
    setIsPromptModalOpen(false);

    try {
        let systemContext = "";
        if (promptMode === 'morph' && engineRef.current) {
            const availableColors = engineRef.current.getUniqueColors().join(', ');
            systemContext = `
                CONTEXT: You are re-assembling an existing pile of lego-like voxels.
                The current pile consists of these colors: [${availableColors}].
                TRY TO USE THESE COLORS if they fit the requested shape.
                If the requested shape absolutely requires different colors, you may use them, but prefer the existing palette to create a "rebuilding" effect.
                The model should be roughly the same volume as the previous one.
            `;
        } else {
            systemContext = `
                CONTEXT: You are creating a brand new voxel art scene from scratch.
                Be creative with colors.
            `;
        }

        const response = await fetch("/api/generate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                prompt,
                promptMode,
                systemContext
            })
        });

        if (!response.ok) {
            const errData = await response.json();
            throw new Error(errData.error || "Failed to generate voxel art");
        }

        const rawData = await response.json();
        if (Array.isArray(rawData)) {
            // Validate and transform to VoxelData
            const voxelData: VoxelData[] = rawData.map((v: any) => {
                let colorStr = v.color || '#cccccc';
                if (colorStr.startsWith('#')) colorStr = colorStr.substring(1);
                const colorInt = parseInt(colorStr, 16);
                
                return {
                    x: Number(v.x) || 0,
                    y: Number(v.y) || 0,
                    z: Number(v.z) || 0,
                    color: isNaN(colorInt) ? 0xCCCCCC : colorInt,
                    part: v.part
                };
            });

            if (engineRef.current) {
                if (promptMode === 'create') {
                    engineRef.current.loadInitialModel(voxelData);
                    setCustomBuilds(prev => [...prev, { name: prompt, data: voxelData }]);
                    setCurrentBaseModel(prompt);
                } else {
                    engineRef.current.rebuild(voxelData);
                    // Store baseModel to scope this rebuild to the current scene
                    setCustomRebuilds(prev => [...prev, { 
                        name: prompt, 
                        data: voxelData,
                        baseModel: currentBaseModel 
                    }]);
                }
            }
        }
    } catch (err: any) {
        console.error("Generation failed", err);
        alert(err.message || "Oops! Something went wrong generating the model.");
    } finally {
        setIsGenerating(false);
    }
  };

  // Filter rebuilds to only show those relevant to the current base model
  const relevantRebuilds = customRebuilds.filter(
      r => r.baseModel === currentBaseModel
  );

  return (
    <div className="relative w-full h-screen bg-[#f0f2f5] overflow-hidden">
      {/* 3D Container */}
      <motion.div 
        ref={containerRef} 
        animate={isCaptured ? { scale: 0.98 } : { scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className="absolute inset-0 z-0 origin-center" 
      />
      
      {/* UI Overlay */}
      <UIOverlay 
        voxelCount={voxelCount}
        appState={appState}
        currentBaseModel={currentBaseModel}
        customBuilds={customBuilds}
        customRebuilds={relevantRebuilds} 
        isAutoRotate={isAutoRotate}
        isInfoVisible={showWelcome}
        isGenerating={isGenerating}
        onDismantle={handleDismantle}
        onExplode={handleExplode}
        onRebuild={handleRebuild}
        onNewScene={handleNewScene}
        onSelectCustomBuild={handleSelectCustomBuild}
        onSelectCustomRebuild={handleSelectCustomRebuild}
        onPromptCreate={() => openPrompt('create')}
        onPromptMorph={() => openPrompt('morph')}
        onShowJson={handleShowJson}
        onDownloadJson={handleDownloadJson}
        onImportJson={handleImportClick}
        onToggleRotation={handleToggleRotation}
        isCinematicMode={isCinematicMode}
        onToggleCinematicMode={handleToggleCinematicMode}
        weatherMode={weatherMode}
        onSetWeatherMode={handleSetWeatherMode}
        isColorCycleEnabled={isColorCycleEnabled}
        onToggleColorCycle={handleToggleColorCycle}
        scrollAction={scrollAction}
        onChangeScrollAction={handleSetScrollAction}
        mirrorMode={mirrorMode}
        onChangeMirrorMode={handleSetMirrorMode}
        randomRotationEnabled={randomRotationEnabled}
        onToggleRandomRotation={handleToggleRandomRotation}
        emissivePulseEnabled={emissivePulseEnabled}
        onToggleEmissivePulse={handleToggleEmissivePulse}
        onToggleInfo={() => setShowWelcome(!showWelcome)}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetCamera={handleResetCamera}
        onCenterView={handleCenterView}
        onCaptureScreenshot={handleScreenshot}
        onExportHighRes={handleExportHighRes}
        envMode={envMode}
        onToggleEnvironment={handleToggleEnvironment}
        surfaceTexture={surfaceTexture}
        onSetSurfaceTexture={handleSetSurfaceTexture}
        isWindEnabled={isWindEnabled}
        onToggleWind={handleToggleWind}
        ambientIntensity={ambientIntensity}
        lightingMode={lightingMode}
        timeOfDay={timeOfDay}
        onChangeAmbientIntensity={handleSetAmbientIntensity}
        onChangeLightingMode={handleSetLightingMode}
        onChangeTimeOfDay={handleSetTimeOfDay}
        isPaintMode={isPaintMode}
        activeColor={activeColor}
        onTogglePaintMode={handleTogglePaintMode}
        onSetActiveColor={handleSetActiveColor}
        modelStats={modelStats}
        isMusicPlaying={isMusicPlaying}
        onToggleMusic={handleToggleMusic}
        soundPreset={soundPreset}
        onSelectSoundPreset={handleSelectSoundPreset}
        musicVolume={musicVolume}
        onMusicVolumeChange={handleMusicVolumeChange}
        synthWaveform={synthWaveform}
        onSynthWaveformChange={handleSynthWaveformChange}
        chordDuration={chordDuration}
        onChordDurationChange={handleChordDurationChange}
        enableChords={enableChords}
        onToggleChords={handleToggleChords}
        enableAmbience={enableAmbience}
        onToggleAmbience={handleToggleAmbience}
        enableMelody={enableMelody}
        onToggleMelody={handleToggleMelody}
        ambientWindIntensity={ambientWindIntensity}
        onAmbientWindIntensityChange={handleAmbientWindIntensityChange}
        ambientWaveIntensity={ambientWaveIntensity}
        onAmbientWaveIntensityChange={handleAmbientWaveIntensityChange}
        ambientCityNoiseIntensity={ambientCityNoiseIntensity}
        onAmbientCityNoiseIntensityChange={handleAmbientCityNoiseIntensityChange}
        onApplyGravity={handleApplyGravity}
        onUndo={handleUndo}
        onClear={handleClear}
        canUndo={canUndo}
        hoveredVoxelCoords={hoveredVoxelCoords}
        currentUser={currentUser}
        onLogout={handleLogout}
        isVRSupported={isVRSupported}
        onEnterVR={handleEnterVR}
        isMagnifierEnabled={isMagnifierEnabled}
        onToggleMagnifier={() => setIsMagnifierEnabled(!isMagnifierEnabled)}
      />

      <VoiceAssistant
        onToggleRotation={handleToggleRotation}
        onClear={handleClear}
        onApplyGravity={handleApplyGravity}
        onDismantle={handleDismantle}
        onExplode={handleExplode}
        onUndo={handleUndo}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetCamera={handleResetCamera}
        onCenterView={handleCenterView}
        onToggleEnvironment={handleToggleEnvironment}
        onToggleWind={handleToggleWind}
        onToggleMusic={handleToggleMusic}
        isMusicPlaying={isMusicPlaying}
        isAutoRotate={isAutoRotate}
        onCaptureScreenshot={handleScreenshot}
        onTogglePaintMode={handleTogglePaintMode}
        onPromptSubmit={handlePromptSubmit}
        onNewScene={handleNewScene}
        onRebuild={handleRebuild}
        isGenerating={isGenerating}
        onEnterVR={handleEnterVR}
        isMagnifierEnabled={isMagnifierEnabled}
        onToggleMagnifier={() => setIsMagnifierEnabled(!isMagnifierEnabled)}
      />

      {isMagnifierEnabled && (
        <MagnifyingLens containerRef={containerRef} />
      )}

      {/* Modals & Screens */}
      
      <WelcomeScreen visible={showWelcome} onClose={() => setShowWelcome(false)} />

      <JsonModal 
        isOpen={isJsonModalOpen}
        onClose={() => setIsJsonModalOpen(false)}
        data={jsonData}
        isImport={jsonModalMode === 'import'}
        onImport={handleJsonImport}
      />

      <PromptModal
        isOpen={isPromptModalOpen}
        mode={promptMode}
        onClose={() => setIsPromptModalOpen(false)}
        onSubmit={handlePromptSubmit}
      />

      {/* Visual Screenshot Feedback Overlays */}
      <AnimatePresence>
        {showFlash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.95, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeInOut" }}
            onAnimationComplete={() => setShowFlash(false)}
            className="absolute inset-0 bg-white pointer-events-none z-50 mix-blend-screen"
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showShutter && (
          <div className="absolute inset-0 pointer-events-none z-45 flex flex-col justify-between">
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: ["0%", "15%", "0%"] }}
              exit={{ height: 0 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              onAnimationComplete={() => setShowShutter(false)}
              className="w-full bg-slate-950"
            />
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: ["0%", "15%", "0%"] }}
              exit={{ height: 0 }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
              className="w-full bg-slate-950"
            />
          </div>
        )}
      </AnimatePresence>

      {/* Keyboard Shortcut Toast Notifications */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex flex-col gap-2 items-center">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95, transition: { duration: 0.15 } }}
              transition={{ type: "spring", stiffness: 300, damping: 25 }}
              className="bg-slate-900/90 backdrop-blur-md border border-slate-700/50 shadow-2xl rounded-2xl py-2.5 px-4 flex items-center gap-3 text-white text-xs font-semibold pointer-events-auto"
            >
              <span className="text-slate-100">{toast.message}</span>
              {toast.actionText && (
                <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded-md font-mono">
                  {toast.actionText}
                </span>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Screenshot Preview Toast */}
      <AnimatePresence>
        {screenshotPreview && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9, x: 20 }}
            animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
            exit={{ opacity: 0, y: -20, scale: 0.9, transition: { duration: 0.2 } }}
            transition={{ type: "spring", stiffness: 260, damping: 20 }}
            className="absolute top-6 right-6 z-50 max-w-sm bg-slate-950/95 backdrop-blur-md border border-slate-700/50 rounded-2xl p-4 shadow-2xl flex gap-4 text-white items-center pointer-events-auto"
          >
            <div className="relative w-16 h-16 bg-slate-900 rounded-xl overflow-hidden border border-slate-700/50 flex-shrink-0 shadow-inner">
              <img
                src={screenshotPreview.url}
                alt="Screenshot Preview"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent pointer-events-none" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <div className="p-1 rounded-md bg-emerald-500/20 text-emerald-400">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-400">Voxel Art Saved</span>
              </div>
              <p className="text-sm font-semibold text-slate-100 truncate">{screenshotPreview.filename}</p>
              <p className="text-[11px] text-slate-400">Saved to your downloads</p>
            </div>
            <button
              onClick={() => setScreenshotPreview(null)}
              className="text-slate-400 hover:text-white transition-colors p-1"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default App;
