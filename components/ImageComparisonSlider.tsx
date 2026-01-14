import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Check, ChevronsLeftRight } from 'lucide-react';

interface ImageComparisonSliderProps {
    beforeImage: string;
    afterImage: string;
    onClose: () => void;
    onApply: () => void;
}

export const ImageComparisonSlider: React.FC<ImageComparisonSliderProps> = ({
    beforeImage,
    afterImage,
    onClose,
    onApply
}) => {
    // Use refs for direct DOM manipulation to avoid re-renders on drag
    const containerRef = useRef<HTMLDivElement>(null);
    const handleRef = useRef<HTMLDivElement>(null);
    const clippedImageRef = useRef<HTMLDivElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    
    // Zoom & Pan State
    const [zoomLevel, setZoomLevel] = useState(1);
    const [pan, setPan] = useState({ x: 0, y: 0 });
    const [isPanning, setIsPanning] = useState(false);
    const startPanRef = useRef({ x: 0, y: 0 });

    const ticking = useRef(false);

    const updatePosition = useCallback((clientX: number) => {
        if (!containerRef.current || !handleRef.current || !clippedImageRef.current) return;

        const rect = containerRef.current.getBoundingClientRect();
        const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
        const percentage = (x / rect.width) * 100;

        // Direct DOM update for performance (60fps)
        handleRef.current.style.transform = `translateX(-50%)`;
        handleRef.current.style.left = `${percentage}%`;
        clippedImageRef.current.style.clipPath = `inset(0 ${100 - percentage}% 0 0)`;
        
        ticking.current = false;
    }, []);

    const handleMouseDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        // Check for Middle Click (button 1) -> Pan
        if ('button' in e && e.button === 1) {
            e.preventDefault();
            setIsPanning(true);
            const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
            const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
            startPanRef.current = { x: clientX - pan.x, y: clientY - pan.y };
            return;
        }

        // Left Click -> Slider Drag
        // Only allow slider drag if not panning
        setIsDragging(true);
    }, [pan]);

    const handleMouseUp = useCallback(() => {
        setIsDragging(false);
        setIsPanning(false);
    }, []);

    const handleMouseMove = useCallback((e: MouseEvent) => {
        if (isPanning) {
            e.preventDefault();
            const newX = e.clientX - startPanRef.current.x;
            const newY = e.clientY - startPanRef.current.y;
            setPan({ x: newX, y: newY });
            return;
        }

        if (!isDragging) return;
        e.preventDefault(); 
        
        if (!ticking.current) {
            ticking.current = true;
            requestAnimationFrame(() => {
                updatePosition(e.clientX);
            });
        }
    }, [isDragging, isPanning, updatePosition]);

    const handleWheel = useCallback((e: React.WheelEvent) => {
        e.stopPropagation();
        // Simple zoom logic
        const delta = -e.deltaY * 0.001;
        setZoomLevel(prev => Math.min(5, Math.max(1, prev + delta)));
    }, []);

    const handleTouchMove = useCallback((e: TouchEvent) => {
        if (!isDragging) return;
        if (!ticking.current) {
            ticking.current = true;
            requestAnimationFrame(() => {
                updatePosition(e.touches[0].clientX);
            });
        }
    }, [isDragging, updatePosition]);

    useEffect(() => {
        if (isDragging || isPanning) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
            window.addEventListener('touchmove', handleTouchMove);
            window.addEventListener('touchend', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
            window.removeEventListener('touchmove', handleTouchMove);
            window.removeEventListener('touchend', handleMouseUp);
        };
    }, [isDragging, isPanning, handleMouseMove, handleMouseUp, handleTouchMove]);

    return (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black/90 backdrop-blur-md animate-in fade-in duration-300">
            {/* Header */}
            <div className="w-full max-w-5xl px-6 py-4 flex items-center justify-between shrink-0 relative z-50">
                <div className="text-white">
                    <h3 className="text-lg font-bold">Compare Results</h3>
                    <p className="text-xs text-slate-400">Drag the slider to compare original vs edited image</p>
                </div>
                <div className="flex items-center gap-3">
                    <button 
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl border border-white/10 text-slate-300 hover:text-white hover:bg-white/5 transition-colors text-sm font-medium"
                    >
                        Discard
                    </button>
                    <button 
                        onClick={onApply}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/20 transition-all active:scale-95 text-sm font-bold flex items-center gap-2"
                    >
                        <Check size={16} />
                        Apply Change
                    </button>
                </div>
            </div>

            {/* Comparison Area */}
            <div 
                className="flex-1 w-full max-w-5xl p-6 flex items-center justify-center min-h-0 relative"
                onWheel={handleWheel}
            >
                <div 
                    ref={containerRef}
                    className="relative w-full h-full max-h-[80vh] aspect-[4/3] select-none rounded-2xl border border-white/10 shadow-2xl bg-[#05070A] touch-none transition-[transform] duration-75 ease-out"
                    style={{ 
                        transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoomLevel})`,
                        cursor: isPanning ? 'grabbing' : (zoomLevel > 1 ? 'grab' : 'ew-resize')
                    }}
                    onMouseDown={handleMouseDown}
                    onTouchStart={handleMouseDown}
                >
                    {/* After Image (Background - Right Side) */}
                    <img 
                        src={afterImage} 
                        className="absolute inset-0 w-full h-full object-contain pointer-events-none" 
                        alt="After" 
                    />
                    
                    {/* Before Image (Foreground - Left Side - Clipped) */}
                    <div 
                        ref={clippedImageRef}
                        className="absolute inset-0 overflow-hidden pointer-events-none will-change-[clip-path]"
                        style={{ clipPath: `inset(0 50% 0 0)` }}
                    >
                        <img 
                            src={beforeImage} 
                            className="absolute inset-0 w-full h-full object-contain" 
                            alt="Before" 
                        />
                         {/* Label for Before */}
                        <div className="absolute top-4 left-4 px-3 py-1 bg-black/50 backdrop-blur-md rounded-full border border-white/10 text-xs font-bold text-white/80">
                            Original
                        </div>
                    </div>

                    {/* Label for After */}
                    <div className="absolute top-4 right-4 px-3 py-1 bg-indigo-500/50 backdrop-blur-md rounded-full border border-indigo-400/30 text-xs font-bold text-white/90">
                        Edited
                    </div>

                    {/* Slider Handle */}
                    <div 
                        ref={handleRef}
                        className="absolute top-0 bottom-0 w-1 bg-white cursor-ew-resize shadow-[0_0_20px_rgba(0,0,0,0.5)] z-10 hover:w-1.5 transition-[width] duration-200 ease-out will-change-[left]"
                        style={{ left: `50%`, transform: 'translateX(-50%)' }}
                    >
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center text-indigo-600 transform hover:scale-110 transition-transform">
                            <ChevronsLeftRight size={16} />
                        </div>
                    </div>
                </div>
                
                {/* Middle Click Hint */}
                <div className="absolute bottom-6 left-6 opacity-30 text-[9px] font-mono uppercase tracking-[0.2em] pointer-events-none text-white z-50">Mouse Middle-Click Drag to Pan • Scroll to Zoom</div>
            </div>
        </div>
    );
};
