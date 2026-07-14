/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/


import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { AppState, SimulationVoxel, RebuildTarget, VoxelData } from '../types';
import { CONFIG, COLORS } from '../utils/voxelConstants';

interface WindStreak {
  x: number;
  y: number;
  z: number;
  speed: number;
  length: number;
}

interface WeatherParticle {
  x: number;
  y: number;
  z: number;
  speedY: number;
  speedX: number;
  speedZ: number;
  wobbleSpeed: number;
  wobbleAxis: number;
  size: number;
}

export class VoxelEngine {
  private container: HTMLElement;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private controls: OrbitControls;
  private instanceMesh: THREE.InstancedMesh | null = null;
  private dummy = new THREE.Object3D();
  private hoverCursor: THREE.Group | null = null;
  
  private ambientLight: THREE.AmbientLight;
  private dirLight: THREE.DirectionalLight;
  private ambientIntensity: number = 0.7;
  private lightingMode: 'soft' | 'neutral' | 'dramatic' = 'neutral';
  private timeOfDay: number = 12.0;
  
  private voxels: SimulationVoxel[] = [];
  private rebuildTargets: RebuildTarget[] = [];
  private rebuildStartTime: number = 0;
  
  private state: AppState = AppState.STABLE;
  private onStateChange: (state: AppState) => void;
  private onCountChange: (count: number) => void;
  private animationId: number = 0;
  
  // WebXR Properties
  private controller1: THREE.Group | null = null;
  private controller2: THREE.Group | null = null;
  
  private floor: THREE.Mesh | null = null;
  private gridHelper: THREE.GridHelper | null = null;
  private currentEnv: 'light' | 'dark' | 'grid' = 'light';
  private surfaceTexture: 'matte' | 'glossy' | 'emissive' = 'matte';
  private history: VoxelData[][] = [];
  private maxHistorySize = 30;

  // Bird animation properties
  private hasBirdParts: boolean = false;
  private wingLPivotX: number = -2.5;
  private wingRPivotX: number = 2.5;
  private bodyCenterY: number = 5.0;
  private headPivotX: number = 0;
  private headPivotY: number = 10.0;
  private headPivotZ: number = 0.5;
  private tailPivotX: number = 0;
  private tailPivotY: number = 5.0;
  private tailPivotZ: number = -3.0;

  // Wind streaks properties
  private windStreaks: WindStreak[] = [];
  private windMesh: THREE.InstancedMesh | null = null;
  private isWindEnabled: boolean = true;
  private lastTime: number = Date.now();
  private soundPreset: 'forest' | 'ocean' | 'city' = 'forest';
  private windIntensity: number = 0.5;

  // Paint mode properties
  public isPaintMode: boolean = false;
  public activeColor: string = '#6366f1';
  public onModelChange?: () => void;
  public onHoverVoxel?: (coords: { x: number; y: number; z: number } | null) => void;
  private pointerDownX = 0;
  private pointerDownY = 0;

  // Cinematic Mode properties
  private isCinematicMode: boolean = false;
  private cinematicTime: number = 0;
  private cinematicTransitionProgress: number = 0;
  private cinematicStartPosition: THREE.Vector3 = new THREE.Vector3();
  private lastAnimateTime: number = Date.now();
  public onCinematicChange?: (active: boolean) => void;

  // Weather properties
  private weatherMode: 'none' | 'rain' | 'snow' = 'none';
  private weatherParticles: WeatherParticle[] = [];
  private weatherMesh: THREE.InstancedMesh | null = null;
  public onWeatherChange?: (mode: 'none' | 'rain' | 'snow') => void;

  public setWeatherMode(mode: 'none' | 'rain' | 'snow') {
    if (this.weatherMode === mode) return;
    this.weatherMode = mode;
    this.initWeather();
    this.onWeatherChange?.(mode);
  }

  public getWeatherMode(): 'none' | 'rain' | 'snow' {
    return this.weatherMode;
  }

  // Color Cycle properties
  private isColorCycleEnabled: boolean = false;
  private colorCycleTime: number = 0;
  private colorCycleSpeed: number = 0.5;
  public onColorCycleChange?: (enabled: boolean) => void;

  public setColorCycleEnabled(enabled: boolean) {
    if (this.isColorCycleEnabled === enabled) return;
    this.isColorCycleEnabled = enabled;
    
    if (!enabled) {
      // Restore original voxel colors
      this.voxels.forEach(v => {
        if (v.originalColor) {
          v.color.copy(v.originalColor);
        }
      });
      // Force draw to apply restored colors
      this.draw();
    }
    this.onColorCycleChange?.(enabled);
  }

  public getColorCycleEnabled(): boolean {
    return this.isColorCycleEnabled;
  }

  // Mirror Mode properties
  private mirrorMode: 'none' | 'x' | 'y' | 'xy' = 'none';
  public onMirrorModeChange?: (mode: 'none' | 'x' | 'y' | 'xy') => void;

  public setMirrorMode(mode: 'none' | 'x' | 'y' | 'xy') {
    if (this.mirrorMode === mode) return;
    this.mirrorMode = mode;
    this.onMirrorModeChange?.(mode);
  }

  public getMirrorMode(): 'none' | 'x' | 'y' | 'xy' {
    return this.mirrorMode;
  }

  // Random Rotation properties
  private isRandomRotationEnabled: boolean = false;
  public onRandomRotationChange?: (enabled: boolean) => void;

  public setRandomRotationEnabled(enabled: boolean) {
    if (this.isRandomRotationEnabled === enabled) return;
    this.isRandomRotationEnabled = enabled;
    
    if (this.state === AppState.STABLE) {
      this.voxels.forEach(v => {
        if (enabled) {
          // Slight random rotation (e.g., ±0.15 radians (~8.5 degrees) for an organic look)
          v.rx = (Math.random() - 0.5) * 0.15;
          v.ry = (Math.random() - 0.5) * 0.15;
          v.rz = (Math.random() - 0.5) * 0.15;
        } else {
          v.rx = 0;
          v.ry = 0;
          v.rz = 0;
        }
      });
      this.draw();
    }
    
    this.onRandomRotationChange?.(enabled);
  }

  public getRandomRotationEnabled(): boolean {
    return this.isRandomRotationEnabled;
  }

  // Emissive Pulse properties
  private isEmissivePulseEnabled: boolean = false;
  public onEmissivePulseChange?: (enabled: boolean) => void;

  public setEmissivePulseEnabled(enabled: boolean) {
    if (this.isEmissivePulseEnabled === enabled) return;
    this.isEmissivePulseEnabled = enabled;
    
    // If disabled, reset the intensity back to standard
    if (!enabled && this.surfaceTexture === 'emissive' && this.instanceMesh && this.instanceMesh.material) {
      const material = this.instanceMesh.material as THREE.MeshStandardMaterial;
      material.emissiveIntensity = 0.6;
    }
    
    this.onEmissivePulseChange?.(enabled);
  }

  public getEmissivePulseEnabled(): boolean {
    return this.isEmissivePulseEnabled;
  }

  public setCinematicMode(enabled: boolean) {
    if (this.isCinematicMode === enabled) return;
    this.isCinematicMode = enabled;
    
    if (enabled) {
      this.cinematicTime = 0;
      this.cinematicTransitionProgress = 0;
      this.cinematicStartPosition.copy(this.camera.position);
      if (this.controls) {
        this.controls.enabled = false;
      }
    } else {
      if (this.controls) {
        this.controls.enabled = true;
        this.controls.update();
      }
    }
    
    this.onCinematicChange?.(enabled);
  }

  public getCinematicMode(): boolean {
    return this.isCinematicMode;
  }

  // Scroll wheel properties
  private scrollAction: 'zoom' | 'color' | 'disabled' = 'zoom';
  public onCycleColor?: (direction: 'forward' | 'backward') => void;

  public setScrollAction(action: 'zoom' | 'color' | 'disabled') {
    this.scrollAction = action;
    if (this.controls) {
      this.controls.enableZoom = (action === 'zoom');
    }
  }

  public getScrollAction(): 'zoom' | 'color' | 'disabled' {
    return this.scrollAction;
  }

  private onWheel = (e: WheelEvent) => {
    if (this.scrollAction === 'color') {
      e.preventDefault();
      const direction = e.deltaY > 0 ? 'forward' : 'backward';
      this.onCycleColor?.(direction);
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    if (this.isCinematicMode) {
      this.setCinematicMode(false);
    }
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
  };

  private onPointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.pointerDownX;
    const dy = e.clientY - this.pointerDownY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 4) {
      this.handleCanvasClick(e);
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.onHoverVoxel) return;

    if (!this.instanceMesh || this.voxels.length === 0 || this.state !== AppState.STABLE) {
      this.onHoverVoxel(null);
      if (this.hoverCursor) this.hoverCursor.visible = false;
      return;
    }

    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);
    const intersects = raycaster.intersectObject(this.instanceMesh);

    if (intersects.length > 0) {
      const instanceId = intersects[0].instanceId;
      if (instanceId !== undefined && instanceId !== null && instanceId >= 0 && instanceId < this.voxels.length) {
        const v = this.voxels[instanceId];
        this.onHoverVoxel({ x: Math.round(v.x), y: Math.round(v.y), z: Math.round(v.z) });

        // Update hover cursor
        if (this.isPaintMode && this.hoverCursor) {
          this.hoverCursor.position.set(v.x, v.y, v.z);
          this.hoverCursor.visible = true;

          // Dynamically sync colors to activeColor
          const fillMesh = this.hoverCursor.getObjectByName('fill') as THREE.Mesh;
          if (fillMesh && fillMesh.material instanceof THREE.Material) {
            (fillMesh.material as THREE.MeshBasicMaterial).color.set(this.activeColor);
          }
          const wireMesh = this.hoverCursor.getObjectByName('wireframe') as THREE.LineSegments;
          if (wireMesh && wireMesh.material instanceof THREE.Material) {
            (wireMesh.material as THREE.LineBasicMaterial).color.set(this.activeColor);
          }
        } else if (this.hoverCursor) {
          this.hoverCursor.visible = false;
        }
        return;
      }
    }
    this.onHoverVoxel(null);
    if (this.hoverCursor) this.hoverCursor.visible = false;
  };

  constructor(
    container: HTMLElement, 
    onStateChange: (state: AppState) => void,
    onCountChange: (count: number) => void
  ) {
    this.container = container;
    this.onStateChange = onStateChange;
    this.onCountChange = onCountChange;

    // Init Three.js
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(CONFIG.BG_COLOR);
    this.scene.fog = new THREE.Fog(CONFIG.BG_COLOR, 60, 140); // Reduced haze

    this.camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    // Slightly zoomed out start position
    this.camera.position.set(30, 30, 60);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.xr.enabled = true; // Enable WebXR rendering
    container.appendChild(this.renderer.domElement);

    // Register pointer down/up/move listeners on the canvas
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('wheel', this.onWheel, { passive: false });

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.5;
    this.controls.target.set(0, 5, 0);

    // Setup WebXR Controllers for interaction in VR
    this.controller1 = this.renderer.xr.getController(0);
    this.controller1.addEventListener('selectstart', () => this.handleVRControllerSelect());
    this.scene.add(this.controller1);

    this.controller2 = this.renderer.xr.getController(1);
    this.controller2.addEventListener('selectstart', () => this.handleVRControllerSelect());
    this.scene.add(this.controller2);

    // Add visual laser pointers to the controllers
    const laserGeometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -5)
    ]);
    const laserMaterial = new THREE.LineBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.8
    });
    
    const line1 = new THREE.Line(laserGeometry, laserMaterial);
    line1.name = 'line';
    this.controller1.add(line1);

    const line2 = new THREE.Line(laserGeometry, laserMaterial);
    line2.name = 'line';
    this.controller2.add(line2);

    // Lights
    this.ambientLight = new THREE.AmbientLight(0xffffff, this.ambientIntensity);
    this.scene.add(this.ambientLight);

    this.dirLight = new THREE.DirectionalLight(0xffffff, 1.5);
    this.dirLight.position.set(50, 80, 30);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.width = 2048;
    this.dirLight.shadow.mapSize.height = 2048;
    this.dirLight.shadow.camera.left = -40;
    this.dirLight.shadow.camera.right = 40;
    this.dirLight.shadow.camera.top = 40;
    this.dirLight.shadow.camera.bottom = -40;
    this.scene.add(this.dirLight);

    // Floor
    const planeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 1 });
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), planeMat);
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.position.y = CONFIG.FLOOR_Y;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);

    // Grid Helper
    this.gridHelper = new THREE.GridHelper(200, 100, 0x6366f1, 0x475569);
    this.gridHelper.position.y = CONFIG.FLOOR_Y + 0.01;
    this.gridHelper.visible = false;
    this.scene.add(this.gridHelper);

    // Initialize Hover Cursor
    this.hoverCursor = new THREE.Group();
    this.hoverCursor.visible = false;

    // Outer grid/wireframe border
    const boxGeom = new THREE.BoxGeometry(1.02, 1.02, 1.02);
    const edges = new THREE.EdgesGeometry(boxGeom);
    const lineMat = new THREE.LineBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.9,
    });
    const cursorWireframe = new THREE.LineSegments(edges, lineMat);
    cursorWireframe.name = 'wireframe';
    this.hoverCursor.add(cursorWireframe);

    // Inner semi-transparent fill previewing active paint color
    const innerGeom = new THREE.BoxGeometry(0.98, 0.98, 0.98);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x6366f1,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
    });
    const cursorFill = new THREE.Mesh(innerGeom, innerMat);
    cursorFill.name = 'fill';
    this.hoverCursor.add(cursorFill);

    this.scene.add(this.hoverCursor);

    this.initWindStreaks();
    this.initWeather();

    this.animate = this.animate.bind(this);
    this.renderer.setAnimationLoop(this.animate);
  }

  public loadInitialModel(data: VoxelData[]) {
    if (this.voxels.length > 0) {
      this.pushToHistory();
    }
    this.createVoxels(data);
    this.onCountChange(this.voxels.length);
    this.state = AppState.STABLE;
    this.onStateChange(this.state);
    this.onModelChange?.();
  }

  private createVoxels(data: VoxelData[]) {
    // Clear existing
    if (this.instanceMesh) {
      this.scene.remove(this.instanceMesh);
      this.instanceMesh.geometry.dispose();
      if (Array.isArray(this.instanceMesh.material)) {
          this.instanceMesh.material.forEach(m => m.dispose());
      } else {
          this.instanceMesh.material.dispose();
      }
      this.instanceMesh = null;
    }

    this.voxels = data.map((v, i) => {
        const c = new THREE.Color(v.color);
        // Slight color variation for realism
        c.offsetHSL(0, 0, (Math.random() * 0.1) - 0.05);

        let rx = 0;
        let ry = 0;
        let rz = 0;
        if (this.isRandomRotationEnabled) {
          rx = (Math.random() - 0.5) * 0.15;
          ry = (Math.random() - 0.5) * 0.15;
          rz = (Math.random() - 0.5) * 0.15;
        }

        return {
            id: i,
            x: v.x, y: v.y, z: v.z, color: c,
            originalColor: c.clone(),
            part: v.part,
            vx: 0, vy: 0, vz: 0, rx, ry, rz,
            rvx: 0, rvy: 0, rvz: 0
        };
    });

    this.hasBirdParts = this.voxels.some(v => v.part !== undefined);
    if (this.hasBirdParts) {
        const wingLVoxels = this.voxels.filter(v => v.part === 'wing_l');
        if (wingLVoxels.length > 0) {
            this.wingLPivotX = Math.max(...wingLVoxels.map(v => v.x));
        } else {
            this.wingLPivotX = -2.5;
        }

        const wingRVoxels = this.voxels.filter(v => v.part === 'wing_r');
        if (wingRVoxels.length > 0) {
            this.wingRPivotX = Math.min(...wingRVoxels.map(v => v.x));
        } else {
            this.wingRPivotX = 2.5;
        }

        const bodyVoxels = this.voxels.filter(v => v.part === 'body');
        if (bodyVoxels.length > 0) {
            const sumY = bodyVoxels.reduce((sum, v) => sum + v.y, 0);
            this.bodyCenterY = sumY / bodyVoxels.length;
        } else {
            this.bodyCenterY = 5.0;
        }

        const headVoxels = this.voxels.filter(v => v.part === 'head');
        if (headVoxels.length > 0) {
            this.headPivotX = headVoxels.reduce((sum, v) => sum + v.x, 0) / headVoxels.length;
            this.headPivotY = headVoxels.reduce((sum, v) => sum + v.y, 0) / headVoxels.length;
            this.headPivotZ = headVoxels.reduce((sum, v) => sum + v.z, 0) / headVoxels.length;
        } else {
            this.headPivotX = 0;
            this.headPivotY = 10.0;
            this.headPivotZ = 0.5;
        }

        const tailVoxels = this.voxels.filter(v => v.part === 'tail');
        if (tailVoxels.length > 0) {
            this.tailPivotX = 0;
            this.tailPivotY = tailVoxels.reduce((sum, v) => sum + v.y, 0) / tailVoxels.length;
            this.tailPivotZ = Math.max(...tailVoxels.map(v => v.z));
        } else {
            this.tailPivotX = 0;
            this.tailPivotY = 5.0;
            this.tailPivotZ = -3.0;
        }
    }

    if (this.voxels.length > 0) {
      const geometry = new THREE.BoxGeometry(CONFIG.VOXEL_SIZE - 0.05, CONFIG.VOXEL_SIZE - 0.05, CONFIG.VOXEL_SIZE - 0.05);
      const material = this.createMaterialForTexture(this.surfaceTexture);
      this.instanceMesh = new THREE.InstancedMesh(geometry, material, this.voxels.length);
      this.instanceMesh.castShadow = true;
      this.instanceMesh.receiveShadow = true;
      this.scene.add(this.instanceMesh);
      this.draw();
    }
  }

  private draw() {
    if (!this.instanceMesh) return;

    const time = Date.now();
    const animateBird = this.state === AppState.STABLE && this.hasBirdParts;

    // --- Breathing / Bobbing Parameters ---
    const bobY = animateBird ? Math.sin(time * 0.0025) * 0.12 : 0;

    // --- Wing Flap Parameters ---
    const cycleTime = time % 10000; // 10s cycle
    const isFlapping = cycleTime < 2200; // flap for 2.2s
    let flapAngle = 0;
    if (animateBird && isFlapping) {
        const flapProgress = cycleTime / 2200;
        // rapid wing flapping curve scaled by a sine envelope (fade in and out smoothly)
        flapAngle = Math.sin(cycleTime * 0.024) * 0.45 * Math.sin(flapProgress * Math.PI);
    }

    // --- Head Tilt / Yaw Parameters ---
    // Look-around sequence that jerks every few seconds
    const headCycle = (time + 3000) % 8000; // offset cycle
    let yaw = 0;
    let pitch = 0;
    if (animateBird) {
        if (headCycle >= 1200 && headCycle < 3200) {
            // Looking Left
            const localProgress = (headCycle - 1200) / 2000;
            const ease = Math.sin(localProgress * Math.PI); // custom bird jerk curves
            yaw = 0.38 * ease;
            pitch = 0.06 * ease;
        } else if (headCycle >= 4200 && headCycle < 6200) {
            // Looking Right
            const localProgress = (headCycle - 4200) / 2000;
            const ease = Math.sin(localProgress * Math.PI);
            yaw = -0.38 * ease;
            pitch = 0.06 * ease;
        }
    }

    // --- Tail Wiggle Parameters ---
    const tailCycle = time % 4500;
    let tailAngle = 0;
    if (animateBird && tailCycle < 1000) {
        const localProgress = tailCycle / 1000;
        tailAngle = Math.sin(tailCycle * 0.025) * 0.18 * Math.sin(localProgress * Math.PI);
    }

    this.voxels.forEach((v, i) => {
        let posX = v.x;
        let posY = v.y;
        let posZ = v.z;
        let rotX = v.rx;
        let rotY = v.ry;
        let rotZ = v.rz;

        if (animateBird) {
            // 1. General breathing/bobbing for all parts (except legs staying anchored on ground/branch)
            if (v.part !== 'leg_l' && v.part !== 'leg_r') {
                posY += bobY;
            }

            // 2. Wing Flap Rotation
            if (v.part === 'wing_l') {
                const px = this.wingLPivotX;
                const py = v.y + bobY; // rotate with bobbing y-axis factored in
                const dx = posX - px;
                const dy = posY - py;
                
                // Rotation around Z axis (flapping up/down)
                const cosA = Math.cos(flapAngle);
                const sinA = Math.sin(flapAngle);
                posX = px + (dx * cosA - dy * sinA);
                posY = py + (dx * sinA + dy * cosA);
                rotZ += flapAngle;
            } else if (v.part === 'wing_r') {
                const px = this.wingRPivotX;
                const py = v.y + bobY;
                const dx = posX - px;
                const dy = posY - py;

                // Symmetrical flap (opposite direction angle)
                const cosA = Math.cos(-flapAngle);
                const sinA = Math.sin(-flapAngle);
                posX = px + (dx * cosA - dy * sinA);
                posY = py + (dx * sinA + dy * cosA);
                rotZ += -flapAngle;
            }

            // 3. Head Look-around Rotation (affects head, beak, eye, crest)
            else if (v.part === 'head' || v.part === 'beak' || v.part === 'eye' || v.part === 'crest') {
                const px = this.headPivotX;
                const py = this.headPivotY + bobY;
                const pz = this.headPivotZ;

                let dx = posX - px;
                let dy = posY - py;
                let dz = posZ - pz;

                // Rotate around Y axis (yaw)
                if (yaw !== 0) {
                    const cosY = Math.cos(yaw);
                    const sinY = Math.sin(yaw);
                    const rx = dx * cosY - dz * sinY;
                    const rz = dx * sinY + dz * cosY;
                    dx = rx;
                    dz = rz;
                    rotY += yaw;
                }

                // Rotate around X axis (pitch/looking slightly down)
                if (pitch !== 0) {
                    const cosP = Math.cos(pitch);
                    const sinP = Math.sin(pitch);
                    const ry = dy * cosP - dz * sinP;
                    const rz = dy * sinP + dz * cosP;
                    dy = ry;
                    dz = rz;
                    rotX += pitch;
                }

                posX = px + dx;
                posY = py + dy;
                posZ = pz + dz;
            }

            // 4. Tail Wiggle (yaw side to side)
            else if (v.part === 'tail') {
                const px = this.tailPivotX;
                const py = this.tailPivotY + bobY;
                const pz = this.tailPivotZ;

                const dx = posX - px;
                const dz = posZ - pz;

                const cosT = Math.cos(tailAngle);
                const sinT = Math.sin(tailAngle);
                posX = px + (dx * cosT - dz * sinT);
                posZ = pz + (dx * sinT + dz * cosT);
                rotY += tailAngle;
            }
        }

        this.dummy.position.set(posX, posY, posZ);
        this.dummy.rotation.set(rotX, rotY, rotZ);
        this.dummy.updateMatrix();
        this.instanceMesh!.setMatrixAt(i, this.dummy.matrix);
        this.instanceMesh!.setColorAt(i, v.color);
    });

    this.instanceMesh.instanceMatrix.needsUpdate = true;
    this.instanceMesh.instanceColor!.needsUpdate = true;
  }

  public dismantle() {
    if (this.state !== AppState.STABLE) return;
    this.pushToHistory();
    this.state = AppState.DISMANTLING;
    this.onStateChange(this.state);
    this.onModelChange?.();

    this.voxels.forEach(v => {
        v.vx = (Math.random() - 0.5) * 0.8;
        v.vy = Math.random() * 0.5;
        v.vz = (Math.random() - 0.5) * 0.8;
        v.rvx = (Math.random() - 0.5) * 0.2;
        v.rvy = (Math.random() - 0.5) * 0.2;
        v.rvz = (Math.random() - 0.5) * 0.2;
    });
  }

  public explode() {
    if (this.state !== AppState.STABLE) return;
    this.pushToHistory();
    this.state = AppState.EXPLODING;
    this.onStateChange(this.state);
    this.onModelChange?.();

    // Calculate centroid of the current voxel cloud
    let sumX = 0, sumY = 0, sumZ = 0;
    this.voxels.forEach(v => {
      sumX += v.x;
      sumY += v.y;
      sumZ += v.z;
    });
    const count = this.voxels.length;
    const centerX = count > 0 ? sumX / count : 0;
    const centerY = count > 0 ? sumY / count : 0;
    const centerZ = count > 0 ? sumZ / count : 0;

    this.voxels.forEach(v => {
        let dx = v.x - centerX;
        let dy = v.y - centerY;
        let dz = v.z - centerZ;

        // Fallback for zero distance
        if (dx === 0 && dy === 0 && dz === 0) {
          dx = Math.random() - 0.5;
          dy = Math.random() - 0.5;
          dz = Math.random() - 0.5;
        }

        const distance = Math.sqrt(dx*dx + dy*dy + dz*dz);
        const nx = dx / distance;
        const ny = dy / distance;
        const nz = dz / distance;

        // Explosion speed outward: say 1.0 to 2.5 units per frame
        const speed = 0.8 + Math.random() * 1.5;
        v.vx = nx * speed;
        v.vy = ny * speed + 0.4; // Slight extra upward force
        v.vz = nz * speed;

        // Spin quickly!
        v.rvx = (Math.random() - 0.5) * 0.5;
        v.rvy = (Math.random() - 0.5) * 0.5;
        v.rvz = (Math.random() - 0.5) * 0.5;
    });
  }

  private getColorDist(c1: THREE.Color, hex2: number): number {
    const c2 = new THREE.Color(hex2);
    const r = (c1.r - c2.r) * 0.3;
    const g = (c1.g - c2.g) * 0.59;
    const b = (c1.b - c2.b) * 0.11;
    return Math.sqrt(r * r + g * g + b * b);
  }

  public rebuild(targetModel: VoxelData[]) {
    if (this.state === AppState.REBUILDING) return;
    this.pushToHistory();

    const available = this.voxels.map((v, i) => ({ index: i, color: v.color, taken: false }));
    const mappings: RebuildTarget[] = new Array(this.voxels.length).fill(null);

    // Simple greedy matching for colors
    targetModel.forEach(target => {
        let bestDist = 9999;
        let bestIdx = -1;

        for (let i = 0; i < available.length; i++) {
            if (available[i].taken) continue;

            const d = this.getColorDist(available[i].color, target.color);
            // Penalties for wrong material types (green vs wood)
            const isLeafOrWood = (available[i].color.g > 0.4) || (available[i].color.r < 0.25 && available[i].color.b < 0.25);
            const targetIsGreen = target.color === COLORS.GREEN || target.color === COLORS.WOOD;
            const penalty = (isLeafOrWood && !targetIsGreen) ? 100 : 0;

            if (d + penalty < bestDist) {
                bestDist = d + penalty;
                bestIdx = i;
                if (d < 0.01) break; // Perfect match
            }
        }

        if (bestIdx !== -1) {
            available[bestIdx].taken = true;
            const h = Math.max(0, (target.y - CONFIG.FLOOR_Y) / 15);
            mappings[available[bestIdx].index] = {
                x: target.x, y: target.y, z: target.z,
                delay: h * 800
            };
        }
    });

    // Leftover voxels become rubble
    for (let i = 0; i < this.voxels.length; i++) {
        if (!mappings[i]) {
            mappings[i] = {
                x: this.voxels[i].x, y: this.voxels[i].y, z: this.voxels[i].z,
                isRubble: true, delay: 0
            };
        }
    }

    this.rebuildTargets = mappings;
    this.rebuildStartTime = Date.now();
    this.state = AppState.REBUILDING;
    this.onStateChange(this.state);
    this.onModelChange?.();
  }

  private updatePhysics() {
    if (this.state === AppState.DISMANTLING || this.state === AppState.EXPLODING) {
        this.voxels.forEach(v => {
            v.vy -= 0.025; // Gravity
            v.x += v.vx; v.y += v.vy; v.z += v.vz;
            v.rx += v.rvx; v.ry += v.rvy; v.rz += v.rvz;

            // Floor bounce
            if (v.y < CONFIG.FLOOR_Y + 0.5) {
                v.y = CONFIG.FLOOR_Y + 0.5;
                v.vy *= -0.5; v.vx *= 0.9; v.vz *= 0.9;
                v.rvx *= 0.8; v.rvy *= 0.8; v.rvz *= 0.8;
            }
        });
    } else if (this.state === AppState.REBUILDING) {
        const now = Date.now();
        const elapsed = now - this.rebuildStartTime;
        let allDone = true;

        this.voxels.forEach((v, i) => {
            const t = this.rebuildTargets[i];
            if (t.isRubble) return;

            if (elapsed < t.delay) {
                allDone = false;
                return;
            }

            const speed = 0.12;
            v.x += (t.x - v.x) * speed;
            v.y += (t.y - v.y) * speed;
            v.z += (t.z - v.z) * speed;
            // Rotate back to zero
            v.rx += (0 - v.rx) * speed;
            v.ry += (0 - v.ry) * speed;
            v.rz += (0 - v.rz) * speed;

            // Check if reached
            if ((t.x - v.x) ** 2 + (t.y - v.y) ** 2 + (t.z - v.z) ** 2 > 0.01) {
                allDone = false;
            } else {
                // Snap to grid
                v.x = t.x; v.y = t.y; v.z = t.z;
                v.rx = 0; v.ry = 0; v.rz = 0;
            }
        });

        if (allDone) {
            this.state = AppState.STABLE;
            this.onStateChange(this.state);
            this.onModelChange?.();
        }
    }
  }

  private animate() {
    const currentTime = Date.now();
    const dt = Math.min((currentTime - this.lastAnimateTime) / 1000.0, 0.1);
    this.lastAnimateTime = currentTime;

    if (this.isCinematicMode) {
      this.cinematicTime += dt;
      
      // Calculate framing radius based on model bounds
      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      let minZ = Infinity, maxZ = -Infinity;
      
      if (this.voxels.length > 0) {
        this.voxels.forEach(v => {
          if (v.x < minX) minX = v.x;
          if (v.x > maxX) maxX = v.x;
          if (v.y < minY) minY = v.y;
          if (v.y > maxY) maxY = v.y;
          if (v.z < minZ) minZ = v.z;
          if (v.z > maxZ) maxZ = v.z;
        });
      } else {
        minX = -5; maxX = 5;
        minY = 0; maxY = 10;
        minZ = -5; maxZ = 5;
      }
      
      const sizeX = maxX - minX;
      const sizeY = maxY - minY;
      const sizeZ = maxZ - minZ;
      const maxDim = Math.max(sizeX, sizeY, sizeZ, 5);
      const radius = maxDim * 1.6 + 18;

      const target = this.controls.target;
      
      // Compute the smooth orbit path position
      const angle = this.cinematicTime * 0.12; // Very slow, ultra smooth rotation speed
      const heightOffset = Math.sin(this.cinematicTime * 0.20) * (maxDim * 0.25) + (maxDim * 0.35 + 4);
      const idealX = target.x + Math.cos(angle) * radius;
      const idealZ = target.z + Math.sin(angle) * radius;
      const idealY = target.y + heightOffset;
      const idealPos = new THREE.Vector3(idealX, idealY, idealZ);

      if (this.cinematicTransitionProgress < 1.0) {
        this.cinematicTransitionProgress += dt * 0.8; // Smooth 1.25s glide-in transition
        if (this.cinematicTransitionProgress > 1.0) {
          this.cinematicTransitionProgress = 1.0;
        }
        const t = this.cinematicTransitionProgress;
        const easedT = t * t * (3 - 2 * t); // Smoothstep easing
        this.camera.position.lerpVectors(this.cinematicStartPosition, idealPos, easedT);
      } else {
        this.camera.position.copy(idealPos);
      }
      
      this.camera.lookAt(target);
    } else {
      this.controls.update();
    }

    this.updatePhysics();
    this.updateWindStreaks();
    this.updateWeather(dt);
    this.updateColorCycle(dt);

    // Update emissive pulse if active
    if (this.surfaceTexture === 'emissive' && this.isEmissivePulseEnabled && this.instanceMesh && this.instanceMesh.material) {
      const material = this.instanceMesh.material as THREE.MeshStandardMaterial;
      const time = Date.now();
      // Smooth breathing: fades in/out between 0.15 and 0.85
      material.emissiveIntensity = 0.5 + Math.sin(time * 0.0018) * 0.35;
    }
    
    // Optimize: only draw if moving, animating bird parts, in cinematic mode, weather is active, or color cycling is enabled
    if (this.state !== AppState.STABLE || this.controls.autoRotate || this.hasBirdParts || this.isCinematicMode || this.weatherMode !== 'none' || this.isColorCycleEnabled) {
        this.draw();
    }
    
    this.renderer.render(this.scene, this.camera);
  }

  public setSoundPreset(preset: 'forest' | 'ocean' | 'city') {
    this.soundPreset = preset;
    if (this.isWindEnabled) {
      this.initWindStreaks();
    }
  }

  public setWindIntensityValue(intensity: number) {
    this.windIntensity = intensity;
    if (this.isWindEnabled) {
      this.initWindStreaks();
    }
  }

  private initWindStreaks() {
    if (this.windMesh) {
        this.scene.remove(this.windMesh);
        this.windMesh.geometry.dispose();
        if (Array.isArray(this.windMesh.material)) {
            this.windMesh.material.forEach(m => m.dispose());
        } else {
            this.windMesh.material.dispose();
        }
        this.windMesh = null;
    }

    if (!this.isWindEnabled) return;

    // Adjust count based on wind intensity (e.g. 18 to 72 streaks)
    const countMultiplier = 0.4 + this.windIntensity * 1.2;
    const numStreaks = Math.max(10, Math.round(45 * countMultiplier));
    this.windStreaks = [];

    // Base multipliers
    const speedMult = 0.4 + this.windIntensity * 1.2;
    const lengthMult = 0.5 + this.windIntensity * 1.0;

    for (let i = 0; i < numStreaks; i++) {
        this.windStreaks.push({
            x: Math.random() * 50 - 25,
            y: Math.random() * 25 + 1,
            z: Math.random() * 80 - 40,
            speed: (Math.random() * 30 + 35) * speedMult,
            length: (Math.random() * 8 + 6) * lengthMult
        });
    }

    // Set geometry slightly wider for ocean spray or neon digital light
    const boxWidth = this.soundPreset === 'city' ? 0.08 : (this.soundPreset === 'ocean' ? 0.16 : 0.12);
    const geometry = new THREE.BoxGeometry(boxWidth, boxWidth, 1.0);

    // Determine colors based on preset soundscapes
    let colorHex = 0xffffff;
    if (this.soundPreset === 'ocean') {
        colorHex = 0x22d3ee; // beautiful sea spray cyan
    } else if (this.soundPreset === 'city') {
        colorHex = 0xf43f5e; // sleek cyberpunk neon pink/rose
    }

    const material = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: this.soundPreset === 'city' ? 0.55 : (this.soundPreset === 'ocean' ? 0.4 : 0.35),
        depthWrite: false
    });

    this.windMesh = new THREE.InstancedMesh(geometry, material, numStreaks);
    this.windMesh.castShadow = false;
    this.windMesh.receiveShadow = false;
    this.scene.add(this.windMesh);
  }

  private updateWindStreaks() {
    if (!this.windMesh || !this.isWindEnabled) return;

    const currentTime = Date.now();
    const dt = (currentTime - this.lastTime) / 1000.0;
    this.lastTime = currentTime;

    // Guard against huge spikes (e.g. background tab)
    const clampedDt = Math.min(dt, 0.1);

    const bg = (this.scene.background as THREE.Color) || new THREE.Color(0xf1f5f9);

    const dummyMatrix = new THREE.Matrix4();
    const dummyPos = new THREE.Vector3();
    const dummyRot = new THREE.Quaternion();
    const dummyScale = new THREE.Vector3(1, 1, 1);

    const speedMult = 0.4 + this.windIntensity * 1.2;
    const lengthMult = 0.5 + this.windIntensity * 1.0;

    this.windStreaks.forEach((streak, i) => {
        streak.z -= streak.speed * clampedDt;

        if (streak.z < -40) {
            streak.x = Math.random() * 50 - 25;
            streak.y = Math.random() * 25 + 1;
            streak.z = 40;
            streak.speed = (Math.random() * 30 + 35) * speedMult;
            streak.length = (Math.random() * 8 + 6) * lengthMult;
        }

        let opacityFactor = 1.0;
        if (streak.z > 25) {
            opacityFactor = Math.max(0, (40 - streak.z) / 15);
        } else if (streak.z < -25) {
            opacityFactor = Math.max(0, (streak.z - (-40)) / 15);
        }

        dummyPos.set(streak.x, streak.y, streak.z);
        dummyScale.set(1, 1, streak.length);

        dummyMatrix.compose(dummyPos, dummyRot, dummyScale);
        this.windMesh!.setMatrixAt(i, dummyMatrix);

        let baseColor = new THREE.Color(0xffffff);
        if (this.soundPreset === 'ocean') {
            baseColor.setHex(0x22d3ee);
        } else if (this.soundPreset === 'city') {
            baseColor.setHex(0xf43f5e);
        }

        const col = baseColor.lerp(bg, 1.0 - opacityFactor);
        this.windMesh!.setColorAt(i, col);
    });

    this.windMesh.instanceMatrix.needsUpdate = true;
    if (this.windMesh.instanceColor) {
        this.windMesh.instanceColor.needsUpdate = true;
    }
  }

  public setWindEnabled(enabled: boolean) {
    this.isWindEnabled = enabled;
    if (enabled) {
        this.initWindStreaks();
    } else if (this.windMesh) {
        this.scene.remove(this.windMesh);
        this.windMesh.geometry.dispose();
        if (Array.isArray(this.windMesh.material)) {
            this.windMesh.material.forEach(m => m.dispose());
        } else {
            this.windMesh.material.dispose();
        }
        this.windMesh = null;
    }
  }

  public getWindEnabled(): boolean {
    return this.isWindEnabled;
  }

  private initWeather() {
    if (this.weatherMesh) {
      this.scene.remove(this.weatherMesh);
      this.weatherMesh.geometry.dispose();
      if (Array.isArray(this.weatherMesh.material)) {
        this.weatherMesh.material.forEach(m => m.dispose());
      } else {
        this.weatherMesh.material.dispose();
      }
      this.weatherMesh = null;
    }

    if (this.weatherMode === 'none') {
      this.weatherParticles = [];
      return;
    }

    const numParticles = this.weatherMode === 'rain' ? 300 : 180;
    this.weatherParticles = [];

    for (let i = 0; i < numParticles; i++) {
      const x = Math.random() * 80 - 40;
      // Spanning from FLOOR_Y up to ceiling
      const y = CONFIG.FLOOR_Y + Math.random() * 40;
      const z = Math.random() * 80 - 40;
      
      if (this.weatherMode === 'rain') {
        this.weatherParticles.push({
          x,
          y,
          z,
          speedY: Math.random() * 20 + 35, // fast fall
          speedX: Math.random() * 2 - 1,   // slight slant
          speedZ: Math.random() * 2 - 1,
          wobbleSpeed: 0,
          wobbleAxis: 0,
          size: Math.random() * 0.4 + 0.8  // length multiplier
        });
      } else { // snow
        this.weatherParticles.push({
          x,
          y,
          z,
          speedY: Math.random() * 2 + 3,    // slow drift
          speedX: Math.random() * 1.5 - 0.75,
          speedZ: Math.random() * 1.5 - 0.75,
          wobbleSpeed: Math.random() * 3 + 2, // wobble speed
          wobbleAxis: Math.random() * Math.PI * 2,
          size: Math.random() * 0.5 + 0.75  // flake size scale
        });
      }
    }

    let geometry: THREE.BufferGeometry;
    let material: THREE.Material;

    if (this.weatherMode === 'rain') {
      geometry = new THREE.BoxGeometry(0.04, 0.8, 0.04);
      material = new THREE.MeshBasicMaterial({
        color: 0xbae6fd, // light sky cyan-blue
        transparent: true,
        opacity: 0.5,
        depthWrite: false
      });
    } else {
      geometry = new THREE.BoxGeometry(0.12, 0.12, 0.12);
      material = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        depthWrite: false
      });
    }

    this.weatherMesh = new THREE.InstancedMesh(geometry, material, numParticles);
    this.weatherMesh.castShadow = false;
    this.weatherMesh.receiveShadow = false;
    this.scene.add(this.weatherMesh);
  }

  private updateWeather(clampedDt: number) {
    if (!this.weatherMesh || this.weatherMode === 'none') return;

    const dummyMatrix = new THREE.Matrix4();
    const dummyPos = new THREE.Vector3();
    const dummyRot = new THREE.Quaternion();
    const dummyScale = new THREE.Vector3(1, 1, 1);

    const floorLimit = CONFIG.FLOOR_Y;
    const ceilingLimit = CONFIG.FLOOR_Y + 40;

    this.weatherParticles.forEach((particle, i) => {
      // Move downward
      particle.y -= particle.speedY * clampedDt;

      // Drifting horizontally
      if (this.weatherMode === 'rain') {
        particle.x += particle.speedX * clampedDt;
        particle.z += particle.speedZ * clampedDt;
      } else { // snow
        particle.wobbleAxis += particle.wobbleSpeed * clampedDt;
        const driftX = Math.sin(particle.wobbleAxis) * 1.5;
        const driftZ = Math.cos(particle.wobbleAxis) * 1.5;
        particle.x += (particle.speedX + driftX) * clampedDt;
        particle.z += (particle.speedZ + driftZ) * clampedDt;
      }

      // Reset when particle hits the floor or drifts out of range
      if (particle.y < floorLimit || particle.x < -40 || particle.x > 40 || particle.z < -40 || particle.z > 40) {
        particle.y = ceilingLimit;
        particle.x = Math.random() * 80 - 40;
        particle.z = Math.random() * 80 - 40;
        if (this.weatherMode === 'rain') {
          particle.speedY = Math.random() * 20 + 35;
        } else {
          particle.speedY = Math.random() * 2 + 3;
        }
      }

      dummyPos.set(particle.x, particle.y, particle.z);
      
      if (this.weatherMode === 'rain') {
        dummyScale.set(1, particle.size, 1);
      } else {
        dummyScale.set(particle.size, particle.size, particle.size);
      }

      dummyMatrix.compose(dummyPos, dummyRot, dummyScale);
      this.weatherMesh!.setMatrixAt(i, dummyMatrix);
    });

    this.weatherMesh.instanceMatrix.needsUpdate = true;
  }

  private updateColorCycle(dt: number) {
    if (!this.isColorCycleEnabled || this.voxels.length === 0) return;

    this.colorCycleTime += dt * this.colorCycleSpeed;

    this.voxels.forEach((v) => {
      const spatialOffset = (v.x + v.y + v.z) * 0.08;
      const hue = (this.colorCycleTime + spatialOffset) % 1.0;
      v.color.setHSL(hue, 0.85, 0.55);
    });
  }

  public handleResize() {
      if (this.camera && this.renderer) {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
      }
  }
  
  public setAutoRotate(enabled: boolean) {
    if (this.controls) {
        this.controls.autoRotate = enabled;
    }
  }

  public getAmbientIntensity(): number {
    return this.ambientIntensity;
  }

  public getLightingMode(): 'soft' | 'neutral' | 'dramatic' {
    return this.lightingMode;
  }

  public setAmbientIntensity(intensity: number) {
    this.ambientIntensity = intensity;
    if (this.ambientLight) {
      this.ambientLight.intensity = intensity;
    }
  }

  public setLightingMode(mode: 'soft' | 'neutral' | 'dramatic') {
    this.lightingMode = mode;
    if (mode === 'soft') {
      this.setAmbientIntensity(0.8);
      if (this.dirLight) {
        this.dirLight.intensity = 0.8;
        this.dirLight.color.setHex(0xfff1e6); // Warm soft glow
      }
    } else if (mode === 'neutral') {
      this.setAmbientIntensity(0.7);
      if (this.dirLight) {
        this.dirLight.intensity = 1.5;
        this.dirLight.color.setHex(0xffffff); // Pure white light
      }
    } else if (mode === 'dramatic') {
      this.setAmbientIntensity(0.15);
      if (this.dirLight) {
        this.dirLight.intensity = 2.5;
        this.dirLight.color.setHex(0xe0f2fe); // Cool blue dramatic cast
      }
    }
  }

  public getTimeOfDay(): number {
    return this.timeOfDay;
  }

  public setTimeOfDay(time: number) {
    this.timeOfDay = time;

    // Define 5 keyframes for smooth interpolation over 24 hours
    const keyframes = [
      { hour: 0.0,  bgColor: 0x090d16, floorColor: 0x111827, dirLightColor: 0x818cf8, dirLightIntensity: 0.4, ambientIntensity: 0.25 }, // Midnight
      { hour: 6.0,  bgColor: 0xffedd5, floorColor: 0xffe4e6, dirLightColor: 0xfdba74, dirLightIntensity: 1.1, ambientIntensity: 0.60 }, // Morning (Peach-orange)
      { hour: 12.0, bgColor: 0xbae6fd, floorColor: 0xe2e8f0, dirLightColor: 0xffffff, dirLightIntensity: 1.6, ambientIntensity: 0.80 }, // Noon (Sky blue)
      { hour: 18.0, bgColor: 0xfecdd3, floorColor: 0xffe4e6, dirLightColor: 0xf43f5e, dirLightIntensity: 1.3, ambientIntensity: 0.55 }, // Sunset (Rose-pink)
      { hour: 24.0, bgColor: 0x090d16, floorColor: 0x111827, dirLightColor: 0x818cf8, dirLightIntensity: 0.4, ambientIntensity: 0.25 }  // Midnight (Loop)
    ];

    // Find bounding keyframes
    let k1 = keyframes[0];
    let k2 = keyframes[1];
    for (let i = 0; i < keyframes.length - 1; i++) {
      if (time >= keyframes[i].hour && time <= keyframes[i + 1].hour) {
        k1 = keyframes[i];
        k2 = keyframes[i + 1];
        break;
      }
    }

    // Interpolation factor
    const range = k2.hour - k1.hour;
    const factor = range === 0 ? 0 : (time - k1.hour) / range;

    // Linearly interpolate color values
    const bgColor = new THREE.Color(k1.bgColor).lerp(new THREE.Color(k2.bgColor), factor);
    const floorColor = new THREE.Color(k1.floorColor).lerp(new THREE.Color(k2.floorColor), factor);
    const lightColor = new THREE.Color(k1.dirLightColor).lerp(new THREE.Color(k2.dirLightColor), factor);
    
    // Interpolate numeric intensities
    const targetDirIntensity = k1.dirLightIntensity + (k2.dirLightIntensity - k1.dirLightIntensity) * factor;
    const targetAmbientIntensity = k1.ambientIntensity + (k2.ambientIntensity - k1.ambientIntensity) * factor;

    // 1. Update Directional Light Intensity and Color
    if (this.dirLight) {
      this.dirLight.color.copy(lightColor);
      this.dirLight.intensity = targetDirIntensity;
    }

    // 2. Update Ambient Light Intensity
    this.ambientIntensity = targetAmbientIntensity;
    if (this.ambientLight) {
      this.ambientLight.intensity = targetAmbientIntensity;
    }

    // 3. Update Scene Background and Fog
    this.scene.background = bgColor;
    if (this.scene.fog && this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(bgColor);
    }

    // 4. Update Floor Color if visible
    if (this.floor && this.floor.material) {
      (this.floor.material as THREE.MeshStandardMaterial).color.copy(floorColor);
    }

    // 5. Update Sun / Moon Position in an elegant celestial arc
    const radius = 75;
    if (time >= 6.0 && time <= 18.0) {
      // Day Sun Arc (from left -x to right +x)
      const sunAngle = ((time - 6.0) / 12.0) * Math.PI; // 0 to Math.PI
      const x = -Math.cos(sunAngle) * radius;
      const y = Math.sin(sunAngle) * radius + 15;
      const z = 30;
      if (this.dirLight) {
        this.dirLight.position.set(x, y, z);
      }
    } else {
      // Night Moon Arc
      const moonHour = time >= 18.0 ? time - 18.0 : time + 6.0;
      const moonAngle = (moonHour / 12.0) * Math.PI; // 0 to Math.PI
      const x = -Math.cos(moonAngle) * radius;
      const y = Math.sin(moonAngle) * radius + 15;
      const z = -30;
      if (this.dirLight) {
        this.dirLight.position.set(x, y, z);
      }
    }
  }

  public setEnvironment(env: 'light' | 'dark' | 'grid') {
    this.currentEnv = env;
    if (env === 'light') {
      const bgColor = new THREE.Color(0xf0f2f5);
      this.scene.background = bgColor;
      this.scene.fog = new THREE.Fog(0xf0f2f5, 60, 140);
      if (this.floor) {
        (this.floor.material as THREE.MeshStandardMaterial).color.setHex(0xe2e8f0);
        this.floor.visible = true;
      }
      if (this.gridHelper) {
        this.gridHelper.visible = false;
      }
    } else if (env === 'dark') {
      const bgColor = new THREE.Color(0x0f172a);
      this.scene.background = bgColor;
      this.scene.fog = new THREE.Fog(0x0f172a, 60, 140);
      if (this.floor) {
        (this.floor.material as THREE.MeshStandardMaterial).color.setHex(0x1e293b);
        this.floor.visible = true;
      }
      if (this.gridHelper) {
        this.gridHelper.visible = false;
      }
    } else if (env === 'grid') {
      const bgColor = new THREE.Color(0x0b0f19);
      this.scene.background = bgColor;
      this.scene.fog = new THREE.Fog(0x0b0f19, 60, 140);
      if (this.floor) {
        (this.floor.material as THREE.MeshStandardMaterial).color.setHex(0x111827);
        this.floor.visible = true;
      }
      if (this.gridHelper) {
        this.gridHelper.visible = true;
      }
    }
  }

  public zoomIn() {
    if (this.camera && this.controls) {
      const target = this.controls.target;
      const pos = this.camera.position;
      const dir = new THREE.Vector3().subVectors(target, pos);
      const distance = dir.length();
      if (distance > 10) {
        dir.normalize();
        pos.addScaledVector(dir, 5);
        this.controls.update();
      }
    }
  }

  public zoomOut() {
    if (this.camera && this.controls) {
      const target = this.controls.target;
      const pos = this.camera.position;
      const dir = new THREE.Vector3().subVectors(target, pos);
      const distance = dir.length();
      if (distance < 150) {
        dir.normalize();
        pos.addScaledVector(dir, -5);
        this.controls.update();
      }
    }
  }

  public resetCamera() {
    if (this.camera && this.controls) {
      this.camera.position.set(30, 30, 60);
      this.controls.target.set(0, 5, 0);
      this.controls.update();
    }
  }

  public centerView() {
    if (this.camera && this.controls) {
      if (this.voxels.length === 0) {
        this.controls.target.set(0, 5, 0);
        this.controls.update();
        return;
      }

      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      let minZ = Infinity, maxZ = -Infinity;

      this.voxels.forEach(v => {
        if (v.x < minX) minX = v.x;
        if (v.x > maxX) maxX = v.x;
        if (v.y < minY) minY = v.y;
        if (v.y > maxY) maxY = v.y;
        if (v.z < minZ) minZ = v.z;
        if (v.z > maxZ) maxZ = v.z;
      });

      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;
      const centerZ = (minZ + maxZ) / 2;

      const oldTarget = this.controls.target.clone();
      this.controls.target.set(centerX, centerY, centerZ);

      // Move camera by the difference so it doesn't jump abruptly from the user's view angle
      const diff = new THREE.Vector3().subVectors(this.controls.target, oldTarget);
      this.camera.position.add(diff);

      this.controls.update();
    }
  }

  public getVoxels() {
    return this.voxels;
  }

  private createMaterialForTexture(texture: 'matte' | 'glossy' | 'emissive'): THREE.MeshStandardMaterial {
    if (texture === 'glossy') {
      return new THREE.MeshStandardMaterial({
        roughness: 0.15,
        metalness: 0.6
      });
    } else if (texture === 'emissive') {
      const material = new THREE.MeshStandardMaterial({
        roughness: 0.5,
        metalness: 0.1,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.6
      });
      material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          'vec3 totalEmissiveRadiance = emissive;',
          'vec3 totalEmissiveRadiance = emissive * diffuseColor.rgb;'
        );
      };
      return material;
    } else { // matte
      return new THREE.MeshStandardMaterial({
        roughness: 0.95,
        metalness: 0.05
      });
    }
  }

  public getSurfaceTexture(): 'matte' | 'glossy' | 'emissive' {
    return this.surfaceTexture;
  }

  public setSurfaceTexture(texture: 'matte' | 'glossy' | 'emissive') {
    this.surfaceTexture = texture;
    if (this.instanceMesh) {
      const oldMaterial = this.instanceMesh.material;
      this.instanceMesh.material = this.createMaterialForTexture(texture);
      if (Array.isArray(oldMaterial)) {
        oldMaterial.forEach(m => m.dispose());
      } else {
        oldMaterial.dispose();
      }
      this.instanceMesh.material.needsUpdate = true;
    }
  }

  public takeScreenshot(): string {
    if (!this.renderer) return '';
    // Force a render so the buffer is fresh
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  public exportHighResTransparent(width: number, height: number): string {
    if (!this.renderer || !this.camera) return '';

    // Create temporary offscreen renderer
    const tempRenderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true
    });
    tempRenderer.setSize(width, height);
    tempRenderer.shadowMap.enabled = this.renderer.shadowMap.enabled;
    tempRenderer.shadowMap.type = this.renderer.shadowMap.type;

    // Setup temporary camera with correct aspect ratio
    const tempCamera = this.camera.clone();
    tempCamera.aspect = width / height;
    tempCamera.updateProjectionMatrix();

    // Cache current scene values
    const originalBg = this.scene.background;
    const originalFog = this.scene.fog;
    
    // Hide floor and grid helper for true transparency
    const floorVisible = this.floor ? this.floor.visible : false;
    const gridVisible = this.gridHelper ? this.gridHelper.visible : false;

    if (this.floor) this.floor.visible = false;
    if (this.gridHelper) this.gridHelper.visible = false;

    this.scene.background = null;
    this.scene.fog = null;

    // Render
    tempRenderer.render(this.scene, tempCamera);

    // Get data URL
    const dataUrl = tempRenderer.domElement.toDataURL('image/png');

    // Restore original scene values
    this.scene.background = originalBg;
    this.scene.fog = originalFog;
    if (this.floor) this.floor.visible = floorVisible;
    if (this.gridHelper) this.gridHelper.visible = gridVisible;

    // Clean up temporary renderer
    tempRenderer.dispose();

    return dataUrl;
  }

  public getJsonData(): string {
      const data = this.voxels.map((v, i) => ({
          id: i,
          x: +v.x.toFixed(2),
          y: +v.y.toFixed(2),
          z: +v.z.toFixed(2),
          c: '#' + v.color.getHexString()
      }));
      return JSON.stringify(data, null, 2);
  }
  
  public getUniqueColors(): string[] {
    const colors = new Set<string>();
    this.voxels.forEach(v => {
        colors.add('#' + v.color.getHexString());
    });
    return Array.from(colors);
  }

  public paintVoxel(instanceId: number) {
    if (instanceId < 0 || instanceId >= this.voxels.length) return;
    this.pushToHistory();
    
    const indicesToPaint = new Set<number>();
    indicesToPaint.add(instanceId);

    if (this.mirrorMode !== 'none') {
      const originVoxel = this.voxels[instanceId];
      
      // Calculate bounds for vertical/horizontal centering
      let minX = Infinity, maxX = -Infinity;
      let minY = Infinity, maxY = -Infinity;
      
      this.voxels.forEach(v => {
        if (v.x < minX) minX = v.x;
        if (v.x > maxX) maxX = v.x;
        if (v.y < minY) minY = v.y;
        if (v.y > maxY) maxY = v.y;
      });

      const centerX = (minX + maxX) / 2;
      const centerY = (minY + maxY) / 2;

      // Symmetric target coordinates
      const targets: { x: number; y: number; z: number }[] = [];

      // Symmetrical reflections: X plane (left-right), Y plane (top-bottom)
      const tx = Math.abs(centerX) < 0.5 ? -originVoxel.x : (2 * centerX - originVoxel.x);
      const ty = 2 * centerY - originVoxel.y;

      if (this.mirrorMode === 'x' || this.mirrorMode === 'xy') {
        targets.push({ x: tx, y: originVoxel.y, z: originVoxel.z });
      }
      if (this.mirrorMode === 'y' || this.mirrorMode === 'xy') {
        targets.push({ x: originVoxel.x, y: ty, z: originVoxel.z });
      }
      if (this.mirrorMode === 'xy') {
        targets.push({ x: tx, y: ty, z: originVoxel.z });
      }

      // Match targets with closest voxels in the mesh
      targets.forEach(target => {
        const idx = this.voxels.findIndex(v => 
          Math.abs(v.x - target.x) < 0.1 && 
          Math.abs(v.y - target.y) < 0.1 && 
          Math.abs(v.z - target.z) < 0.1
        );
        if (idx !== -1) {
          indicesToPaint.add(idx);
        }
      });
    }

    // Color all symmetric voxels
    indicesToPaint.forEach(idx => {
      const v = this.voxels[idx];
      v.color.set(this.activeColor);
      if (v.originalColor) {
        v.originalColor.set(this.activeColor);
      } else {
        v.originalColor = new THREE.Color(this.activeColor);
      }
    });
    
    // Force redraw of colors
    this.draw();
    this.onModelChange?.();
  }

  private handleCanvasClick(e: PointerEvent) {
    if (!this.isPaintMode || !this.instanceMesh || this.state !== AppState.STABLE) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(mouse, this.camera);
    const intersects = raycaster.intersectObject(this.instanceMesh);

    if (intersects.length > 0) {
      const instanceId = intersects[0].instanceId;
      if (instanceId !== undefined && instanceId !== null) {
        this.paintVoxel(instanceId);
      }
    }
  }

  public clearModel() {
    if (this.voxels.length === 0) return;
    this.pushToHistory();
    this.createVoxels([]);
    this.onCountChange(0);
    this.state = AppState.STABLE;
    this.onStateChange(this.state);
    this.onModelChange?.();
  }

  public pushToHistory() {
    const currentData: VoxelData[] = this.voxels.map(v => ({
      x: v.x,
      y: v.y,
      z: v.z,
      color: parseInt(v.color.getHexString(), 16),
      part: v.part
    }));
    this.history.push(currentData);
    if (this.history.length > this.maxHistorySize) {
      this.history.shift();
    }
  }

  public undo() {
    if (this.history.length === 0) return;
    const previousData = this.history.pop()!;
    this.createVoxels(previousData);
    this.onCountChange(this.voxels.length);
    this.state = AppState.STABLE;
    this.onStateChange(this.state);
    this.onModelChange?.();
  }

  public canUndo(): boolean {
    return this.history.length > 0;
  }

  public applyGravity() {
    if (this.state !== AppState.STABLE) return;
    if (this.voxels.length === 0) return;

    // 1. Find bottom y-level of the sculpture
    let minY = Infinity;
    this.voxels.forEach(v => {
      if (v.y < minY) minY = v.y;
    });

    // 2. Identify connected voxels using Breadth-First Search (BFS) from the bottom layer
    const voxelMap = new Map<string, SimulationVoxel>();
    this.voxels.forEach(v => {
      const key = `${Math.round(v.x)},${Math.round(v.y)},${Math.round(v.z)}`;
      voxelMap.set(key, v);
    });

    const anchored = new Set<number>();
    const queue: SimulationVoxel[] = [];

    // All bottom-layer voxels are initially anchored
    this.voxels.forEach(v => {
      if (Math.round(v.y) === Math.round(minY)) {
        anchored.add(v.id);
        queue.push(v);
      }
    });

    // BFS connection check (6-way face sharing neighbors)
    while (queue.length > 0) {
      const current = queue.shift()!;
      const cx = Math.round(current.x);
      const cy = Math.round(current.y);
      const cz = Math.round(current.z);

      const neighbors = [
        [cx + 1, cy, cz],
        [cx - 1, cy, cz],
        [cx, cy + 1, cz],
        [cx, cy - 1, cz],
        [cx, cy, cz + 1],
        [cx, cy, cz - 1]
      ];

      neighbors.forEach(([nx, ny, nz]) => {
        const key = `${nx},${ny},${nz}`;
        const neighborVoxel = voxelMap.get(key);
        if (neighborVoxel && !anchored.has(neighborVoxel.id)) {
          anchored.add(neighborVoxel.id);
          queue.push(neighborVoxel);
        }
      });
    }

    // Floating voxels are those not reached by the connectivity BFS
    const floatingVoxels = this.voxels.filter(v => !anchored.has(v.id));
    if (floatingVoxels.length === 0) {
      // Everything is already securely grounded!
      return;
    }

    // 3. Compute resting collapsed positions for floating voxels
    // Anchored ones stay put
    const occupied = new Set<string>();
    this.voxels.forEach(v => {
      if (anchored.has(v.id)) {
        occupied.add(`${Math.round(v.x)},${Math.round(v.y)},${Math.round(v.z)}`);
      }
    });

    // Sort floating voxels by Y ascending so they fall bottom-to-top and stack correctly
    const sortedFloating = [...floatingVoxels].sort((a, b) => a.y - b.y);
    const targetPositions = new Map<number, { x: number; y: number; z: number }>();

    // Add anchored positions to target
    this.voxels.forEach(v => {
      if (anchored.has(v.id)) {
        targetPositions.set(v.id, { x: v.x, y: v.y, z: v.z });
      }
    });

    // Run vertical drop simulation for each floating voxel
    sortedFloating.forEach(v => {
      const vx = Math.round(v.x);
      const vz = Math.round(v.z);
      let vy = Math.round(v.y);

      while (vy > minY) {
        const nextY = vy - 1;
        const key = `${vx},${nextY},${vz}`;
        if (occupied.has(key)) {
          break; // Blocked by another voxel below
        }
        vy = nextY;
      }

      targetPositions.set(v.id, { x: vx, y: vy, z: vz });
      occupied.add(`${vx},${vy},${vz}`);
    });

    // Convert positions back to VoxelData for smooth animated transition
    const targetData: VoxelData[] = this.voxels.map(v => {
      const pos = targetPositions.get(v.id) || { x: v.x, y: v.y, z: v.z };
      return {
        x: pos.x,
        y: pos.y,
        z: pos.z,
        color: parseInt(v.color.getHexString(), 16)
      };
    });

    // Push state before gravity collapse
    this.pushToHistory();

    // Trigger smooth rebuild transition to collapsed model
    this.rebuild(targetData);
  }

  public cleanup() {
    if (this.renderer) {
      this.renderer.setAnimationLoop(null);
    }
    cancelAnimationFrame(this.animationId);
    if (this.renderer && this.renderer.domElement) {
      this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
      this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
      this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
      this.renderer.domElement.removeEventListener('wheel', this.onWheel);
    }
    this.container.removeChild(this.renderer.domElement);
    if (this.windMesh) {
      this.scene.remove(this.windMesh);
      this.windMesh.geometry.dispose();
      if (Array.isArray(this.windMesh.material)) {
        this.windMesh.material.forEach(m => m.dispose());
      } else {
        this.windMesh.material.dispose();
      }
      this.windMesh = null;
    }
    if (this.weatherMesh) {
      this.scene.remove(this.weatherMesh);
      this.weatherMesh.geometry.dispose();
      if (Array.isArray(this.weatherMesh.material)) {
        this.weatherMesh.material.forEach(m => m.dispose());
      } else {
        this.weatherMesh.material.dispose();
      }
      this.weatherMesh = null;
    }
    if (this.hoverCursor) {
      this.scene.remove(this.hoverCursor);
      this.hoverCursor.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        } else if (child instanceof THREE.LineSegments) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            child.material.forEach(m => m.dispose());
          } else {
            child.material.dispose();
          }
        }
      });
      this.hoverCursor = null;
    }
    this.renderer.dispose();
  }

  private handleVRControllerSelect() {
    // Trigger haptic vibration feedback if available in the controller
    try {
      const session = this.renderer?.xr?.getSession() as any;
      if (session && session.inputSources) {
        for (const source of session.inputSources) {
          if (source.gamepad && source.gamepad.hapticActuators && source.gamepad.hapticActuators[0]) {
            source.gamepad.hapticActuators[0].vibrate(0.8, 120);
          }
        }
      }
    } catch (e) {
      console.warn("Haptics not supported in this VR context.");
    }

    // Trigger a random high-impact interactive simulation event
    const actions = ['explode', 'dismantle', 'gravity'];
    const chosen = actions[Math.floor(Math.random() * actions.length)];
    if (chosen === 'explode') {
      this.explode();
    } else if (chosen === 'dismantle') {
      this.dismantle();
    } else {
      this.applyGravity();
    }
  }

  public isXRPresenting(): boolean {
    return this.renderer?.xr?.isPresenting || false;
  }

  public async enterVR(): Promise<void> {
    const nav = navigator as any;
    if (!nav.xr) {
      throw new Error("WebXR is not supported by your browser or device.");
    }
    
    try {
      const isSupported = await nav.xr.isSessionSupported('immersive-vr');
      if (!isSupported) {
        throw new Error("Immersive VR is not supported on this device/display.");
      }
      
      const session = await nav.xr.requestSession('immersive-vr', {
        optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking']
      });
      
      await this.renderer.xr.setSession(session);
      console.log("WebXR VR session established successfully.");
    } catch (err: any) {
      console.error("Failed to start WebXR session:", err);
      throw err;
    }
  }
}
