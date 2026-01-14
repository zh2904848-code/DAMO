import React, { useRef, useState, useEffect } from 'react';
import { MousePointer2, X, Loader2, Sparkles, Send } from 'lucide-react';

interface MagicEditCanvasProps {
  imageUrl: string;
  onConfirm: (maskBase64: string | undefined, instruction: string) => void;
  onCancel: () => void;
  zIndex?: number;
}

export const MagicEditCanvas: React.FC<MagicEditCanvasProps> = ({ imageUrl, onConfirm, onCancel, zIndex = 200 }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageDimensions, setImageDimensions] = useState({ width: 0, height: 0 });
  
  // Brush Mode State
  const [isDrawing, setIsDrawing] = useState(false);
  const [brushSize, setBrushSize] = useState(40);
  const [hasMask, setHasMask] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [cursorPos, setCursorPos] = useState<{x: number, y: number} | null>(null);

  // Zoom & Pan State
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const lastPanRef = useRef<{ x: number, y: number } | null>(null);

  useEffect(() => {
    const handleGlobalMouseUp = () => {
        setIsPanning(false);
        lastPanRef.current = null;
    };
    const handleGlobalMouseMove = (e: MouseEvent) => {
        if (isPanning && lastPanRef.current) {
            const dx = e.clientX - lastPanRef.current.x;
            const dy = e.clientY - lastPanRef.current.y;
            setPan(prev => ({ x: prev.x + dx, y: prev.y + dy }));
            lastPanRef.current = { x: e.clientX, y: e.clientY };
        }
    };

    if (isPanning) {
        window.addEventListener('mouseup', handleGlobalMouseUp);
        window.addEventListener('mousemove', handleGlobalMouseMove);
    }
    return () => {
        window.removeEventListener('mouseup', handleGlobalMouseUp);
        window.removeEventListener('mousemove', handleGlobalMouseMove);
    };
  }, [isPanning]);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = imageUrl;
    img.onload = () => {
      setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
      
      // Setup display canvas
      const canvas = canvasRef.current;
      const maskCanvas = maskCanvasRef.current;
      if (!canvas || !maskCanvas) return;

      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      
      maskCanvas.width = img.naturalWidth;
      maskCanvas.height = img.naturalHeight;
      
      // Draw image
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.drawImage(img, 0, 0);

      setImageLoaded(true);
    };
  }, [imageUrl]);

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = maskCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as React.MouseEvent).clientX;
      clientY = (e as React.MouseEvent).clientY;
    }

    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    // Only allow left click for drawing
    if ('button' in e && e.button !== 0) return;

    setIsDrawing(true);
    const { x, y } = getCoordinates(e);
    const ctx = maskCanvasRef.current?.getContext('2d');
    
    // Calculate scale to match visual brush size
    const canvas = maskCanvasRef.current;
    let scale = 1;
    if (canvas) {
        const rect = canvas.getBoundingClientRect();
        scale = canvas.width / rect.width;
    }

    if (ctx) {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = '#0000FF'; // Solid Blue
        ctx.lineWidth = brushSize * scale * zoom;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y); // Draw dot
        ctx.stroke();
        setHasMask(true);
    }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing) return;
    const { x, y } = getCoordinates(e);
    const ctx = maskCanvasRef.current?.getContext('2d');
    if (ctx) {
        ctx.lineTo(x, y);
        ctx.stroke();
    }
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    const ctx = maskCanvasRef.current?.getContext('2d');
    if (ctx) ctx.beginPath(); // Reset path
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const rect = maskCanvasRef.current?.getBoundingClientRect();
    if (rect) {
      setCursorPos({
        x: (e.clientX - rect.left) / zoom,
        y: (e.clientY - rect.top) / zoom
      });
    }
    if (isDrawing) draw(e);
  };

  const handleMouseLeave = () => {
      setCursorPos(null);
      if (isDrawing) stopDrawing();
  };

  const handleWheel = (e: React.WheelEvent) => {
      e.stopPropagation();
      const delta = -e.deltaY * 0.001;
      setZoom(prev => Math.min(Math.max(0.1, prev + delta), 5));
  };

  const handleContainerMouseDown = (e: React.MouseEvent) => {
      if (e.button === 1) { // Middle click
          e.preventDefault();
          setIsPanning(true);
          lastPanRef.current = { x: e.clientX, y: e.clientY };
      }
  };

  const getFinalMask = () => {
      if (!maskCanvasRef.current) return null;
      
      // Create a temp canvas to generate the B&W mask
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = imageDimensions.width;
      tempCanvas.height = imageDimensions.height;
      const ctx = tempCanvas.getContext('2d');
      if (!ctx) return null;

      // Fill Black
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);

      // Draw the user's mask (Red) as White
      // We can use the maskCanvas as a source
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(maskCanvasRef.current, 0, 0);
      
      // Convert Red/Alpha pixels to White
      const imageData = ctx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
          // If pixel has alpha/color (from our blue drawing), make it white
          // Our blue drawing is rgba(0, 0, 255, 0.6)
          // But when drawn onto black, it blends.
          // Better approach: Interpret non-black pixels as white.
          if (data[i] > 0 || data[i+1] > 0 || data[i+2] > 0) {
              data[i] = 255;
              data[i+1] = 255;
              data[i+2] = 255;
              data[i+3] = 255;
          }
      }
      ctx.putImageData(imageData, 0, 0);
      
      // Optional: Blur for feathering
      // ctx.filter = 'blur(2px)';
      // ctx.drawImage(tempCanvas, 0, 0); // Self-draw to apply filter?
      
      return tempCanvas.toDataURL('image/png');
  };

  const handleConfirm = () => {
      if (!hasMask || !instruction.trim()) return;
      const mask = getFinalMask();
      if (mask) onConfirm(mask, instruction);
  };
  
  const handleClearMask = () => {
      const ctx = maskCanvasRef.current?.getContext('2d');
      if (ctx) ctx.clearRect(0, 0, imageDimensions.width, imageDimensions.height);
      setHasMask(false);
  };

  return (
    <div className="fixed inset-0 flex flex-col bg-slate-950/90 backdrop-blur-xl animate-in fade-in" style={{ zIndex }}>
       {/* Header */}
       <div className="flex items-center justify-between p-4 border-b border-white/10 bg-black/40">
           <div className="flex items-center gap-4">
               <button onClick={onCancel} className="p-2 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white transition-colors"><X size={20} /></button>
               <div>
                   <h3 className="text-sm font-bold text-white flex items-center gap-2"><Sparkles size={16} className="text-indigo-400" /> Magic Edit</h3>
                   <p className="text-[10px] text-slate-500">Paint over the area to change</p>
               </div>
           </div>
           
           <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Brush Size</span>
                    <input 
                        type="range" 
                        min="10" 
                        max="100" 
                        value={brushSize} 
                        onChange={(e) => setBrushSize(Number(e.target.value))}
                        className="w-24 accent-indigo-500 h-1 bg-white/10 rounded-full appearance-none cursor-pointer"
                    />
                </div>
                <button onClick={handleClearMask} className="px-3 py-1.5 text-xs font-bold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 border border-white/5 rounded-lg transition-colors">
                    Clear Mask
                </button>
           </div>
       </div>

       {/* Canvas Area */}
       <div 
            className="flex-1 overflow-hidden relative flex items-center justify-center bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-900 via-[#05070A] to-[#05070A] p-8"
            onWheel={handleWheel}
            onMouseDown={handleContainerMouseDown}
       >
           {!imageLoaded && <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="animate-spin text-indigo-500" size={32} /></div>}
           <div 
                className="relative shadow-2xl rounded-lg overflow-hidden border border-white/5 origin-center transition-transform duration-75 ease-out" 
                style={{ 
                    maxHeight: '80vh', 
                    maxWidth: '90vw',
                    transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`
                }}
           >
               {/* Base Image Canvas */}
               <canvas 
                   ref={canvasRef}
                   className="max-h-[80vh] max-w-[90vw] object-contain pointer-events-none select-none block"
               />
               
               {/* Mask Drawing Canvas */}
               <canvas 
                   ref={maskCanvasRef}
                   className="absolute inset-0 touch-none cursor-none"
                   style={{ width: '100%', height: '100%', opacity: 0.6 }}
                   onMouseDown={startDrawing}
                   onMouseUp={stopDrawing}
                   onMouseOut={stopDrawing}
                   onTouchStart={startDrawing}
                   onTouchEnd={stopDrawing}
                   onTouchCancel={stopDrawing}
                   onMouseMove={handleMouseMove}
                   onTouchMove={(e) => {
                       if(isDrawing) draw(e);
                       // Update cursor pos for touch? Maybe not needed
                   }}
                   onMouseLeave={handleMouseLeave}
               />

               {/* Custom Brush Cursor */}
               {cursorPos && (
                 <div 
                     className="absolute pointer-events-none z-[100] flex items-center justify-center transition-transform duration-75 ease-out"
                     style={{ 
                         left: cursorPos.x, 
                         top: cursorPos.y,
                         transform: 'translate(-50%, -50%)'
                     }}
                 >
                    {/* Brush Preview */}
                    <div 
                        className="rounded-full border border-white/80 shadow-[0_0_10px_rgba(255,255,255,0.3)] bg-indigo-500/20 backdrop-blur-[1px]" 
                        style={{ width: brushSize, height: brushSize }}
                    />
                    {/* Center Dot */}
                    <div className="absolute w-1 h-1 bg-white rounded-full opacity-80" />
                 </div>
               )}
           </div>

           {/* Instruction Panel */}
           <div className="absolute bottom-8 left-1/2 -translate-x-1/2 w-full max-w-lg px-4">
                <div 
                    className="bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl p-4 flex flex-col gap-3 animate-in slide-in-from-bottom-4 duration-300"
                >
                    <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-white flex items-center gap-1.5"><Sparkles size={12} className="text-indigo-400" /> Describe Change</h4>
                    </div>
                    <div className="flex gap-2">
                        <textarea 
                            autoFocus
                            value={instruction}
                            onChange={(e) => setInstruction(e.target.value)}
                            placeholder="e.g., Change beige sweater to black shirt..."
                            className="flex-1 h-12 bg-black/50 border border-white/10 rounded-xl p-3 text-xs text-white placeholder-slate-500 focus:border-indigo-500 outline-none resize-none"
                            onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleConfirm(); }}}
                        />
                        <button 
                            onClick={handleConfirm}
                            disabled={!instruction.trim() || !hasMask}
                            className="px-6 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white text-xs font-bold rounded-xl shadow-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex flex-col items-center justify-center gap-0.5 min-w-[80px]"
                        >
                            <Send size={14} />
                            <span>Run</span>
                        </button>
                    </div>
                    {!hasMask && <p className="text-[10px] text-amber-500/80 flex items-center gap-1"><Sparkles size={10} /> Please paint the area to edit first</p>}
                </div>
           </div>
       </div>
    </div>
  );
};