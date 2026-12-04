import { useEffect, useRef } from "react";

type Dot = { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string };

const COLORS = ["200,162,74", "243,231,201", "91,30,87"];
const AMOUNT = 1; 
const FADE = 0.025; 
const MAX_SIZE = 2.2; 

export function CursorSparkles() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c) {
      console.log("❌ Canvas não encontrado!");
      return;
    }
    
    const ctx = c.getContext("2d");
    if (!ctx) return;
    
    console.log("✅ Efeito do mouse montado e rodando!");

    const dots: Dot[] = [];
    let raf: number;
    let last: { x: number; y: number } | null = null;

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      c.width = window.innerWidth * dpr;
      c.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const spawn = (x: number, y: number) => {
      dots.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 0.6,
        vy: Math.random() * 0.5,
        life: 1,
        size: 0.6 + Math.random() * (MAX_SIZE - 0.6),
        color: COLORS[Math.floor(Math.random() * COLORS.length)]!,
      });
    };

    const move = (e: PointerEvent) => {
      if (last) {
        const dist = Math.hypot(e.clientX - last.x, e.clientY - last.y);
        const steps = Math.min(8, Math.floor(dist / 16));
        for (let i = 1; i <= steps; i++) {
          spawn(last.x + ((e.clientX - last.x) * i) / steps, last.y + ((e.clientY - last.y) * i) / steps);
        }
      }
      for (let i = 0; i < AMOUNT; i++) spawn(e.clientX, e.clientY);
      last = { x: e.clientX, y: e.clientY };
      
      if (dots.length > 200) dots.splice(0, dots.length - 200);
    };
    
    const leave = () => { last = null; };

    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.globalCompositeOperation = "source-over"; 
      
      for (let i = dots.length - 1; i >= 0; i--) {
        const d = dots[i]!;
        d.x += d.vx;
        d.y += d.vy;
        d.vy += 0.012; 
        d.life -= FADE;
        
        if (d.life <= 0) { 
          dots.splice(i, 1); 
          continue; 
        }
        
        const twinkle = 0.6 + 0.4 * Math.sin(performance.now() / 60 + i);
        const a = d.life * twinkle;
        
        ctx.fillStyle = `rgba(${d.color},${a})`;
        ctx.shadowColor = `rgba(${d.color},${a})`;
        ctx.shadowBlur = 6;
        
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size * (0.5 + d.life * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      
      raf = requestAnimationFrame(tick);
    };
    tick();

    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    window.addEventListener("resize", resize);
    
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-[9999] h-full w-full" />;
}