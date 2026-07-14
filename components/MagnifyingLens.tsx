import React, { useEffect, useRef, useState } from 'react';

interface MagnifyingLensProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  zoom?: number;
  lensSize?: number;
}

export const MagnifyingLens: React.FC<MagnifyingLensProps> = ({
  containerRef,
  zoom = 2.5,
  lensSize = 160
}) => {
  const lensRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);
  
  // Track pointer position and visibility
  const pointerRef = useRef({ x: 0, y: 0, visible: false });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      // Check if within bounds of the 3D container
      if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
        pointerRef.current = { x: e.clientX, y: e.clientY, visible: true };
        if (!active) setActive(true);
      } else {
        pointerRef.current.visible = false;
        setActive(false);
      }
    };

    const handlePointerLeave = () => {
      pointerRef.current.visible = false;
      setActive(false);
    };

    // Listen on the container
    container.addEventListener('pointermove', handlePointerMove);
    container.addEventListener('pointerleave', handlePointerLeave);
    container.addEventListener('pointerout', handlePointerLeave);

    return () => {
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      container.removeEventListener('pointerout', handlePointerLeave);
    };
  }, [containerRef, active]);

  useEffect(() => {
    let animationFrameId: number;
    const ctx = canvasRef.current?.getContext('2d');

    const updateLens = () => {
      const lens = lensRef.current;
      const canvas = canvasRef.current;
      const container = containerRef.current;

      if (lens && canvas && ctx && container) {
        const { x, y, visible } = pointerRef.current;

        if (visible) {
          // Position the lens centered at the cursor
          // We use translate3d for subpixel antialiasing and GPU acceleration
          const lensLeft = x - lensSize / 2;
          const lensTop = y - lensSize / 2;
          lens.style.transform = `translate3d(${lensLeft}px, ${lensTop}px, 0)`;
          lens.style.opacity = '1';
          lens.style.scale = '1';

          // Get the Three.js WebGL canvas
          const webglCanvas = container.querySelector('canvas');
          if (webglCanvas) {
            const rect = webglCanvas.getBoundingClientRect();
            
            // Mouse coords relative to WebGL canvas
            const relativeX = x - rect.left;
            const relativeY = y - rect.top;

            // Coordinates in the actual WebGL drawing buffer
            const sourceX = relativeX * (webglCanvas.width / rect.width);
            const sourceY = relativeY * (webglCanvas.height / rect.height);

            // Size of the crop area on the WebGL canvas
            const cropSize = lensSize / zoom;

            // Center the crop area at (sourceX, sourceY)
            const sx = sourceX - cropSize / 2;
            const sy = sourceY - cropSize / 2;

            // Clear 2D canvas
            ctx.clearRect(0, 0, lensSize, lensSize);

            // Save context for clipping (to make the magnification circle-shaped)
            ctx.save();
            ctx.beginPath();
            ctx.arc(lensSize / 2, lensSize / 2, lensSize / 2 - 2, 0, Math.PI * 2);
            ctx.clip();

            // Draw the cropped portion of the WebGL canvas onto our 2D canvas
            try {
              ctx.drawImage(
                webglCanvas,
                sx,
                sy,
                cropSize,
                cropSize,
                0,
                0,
                lensSize,
                lensSize
              );
            } catch (err) {
              // Handle edge cases where WebGL canvas is not ready or coordinates are out of bounds
            }

            ctx.restore();
          }
        } else {
          lens.style.opacity = '0';
          lens.style.scale = '0.8';
        }
      }

      animationFrameId = requestAnimationFrame(updateLens);
    };

    animationFrameId = requestAnimationFrame(updateLens);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [containerRef, zoom, lensSize]);

  return (
    <div
      ref={lensRef}
      className="fixed top-0 left-0 pointer-events-none z-[9999] transition-all duration-100 ease-out flex items-center justify-center"
      style={{
        width: lensSize,
        height: lensSize,
        opacity: 0,
        scale: 0.8,
        willChange: 'transform, opacity, scale',
      }}
    >
      {/* Sleek Outer Metalic Glass frame with deep drop shadow */}
      <div className="absolute inset-0 rounded-full border-[6px] border-slate-950/85 bg-transparent shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex items-center justify-center">
        {/* Subtle Inner Lens Highlight reflection */}
        <div className="absolute inset-[2px] rounded-full border border-white/20 pointer-events-none z-10" />
        
        {/* Gloss glare overlay */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-transparent via-white/5 to-white/20 pointer-events-none z-20" />
      </div>

      {/* The Magnified Canvas */}
      <canvas
        ref={canvasRef}
        width={lensSize}
        height={lensSize}
        className="rounded-full bg-slate-900"
      />

      {/* Precise Center Reticle/Crosshair */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
        {/* Minimalist central circle dot */}
        <div className="w-1.5 h-1.5 rounded-full bg-indigo-500/80 border border-white/40 shadow-sm" />
        {/* Thin crosshair lines */}
        <div className="absolute w-4 h-[1px] bg-indigo-500/40" />
        <div className="absolute h-4 w-[1px] bg-indigo-500/40" />
      </div>

      {/* Magnification Factor Indicator Tag */}
      <div className="absolute -bottom-2 px-1.5 py-0.5 rounded-md bg-slate-900/90 text-[9px] font-black tracking-wider text-indigo-400 border border-slate-800 shadow-lg select-none uppercase z-40">
        {zoom}x Zoom
      </div>
    </div>
  );
};
