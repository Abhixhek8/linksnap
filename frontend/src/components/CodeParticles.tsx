import { useEffect, useRef } from "react";

const SYMBOLS = ["0", "1", "{", "}", "<", "/", ">", ";", "="];

// Glowing code characters that drift upwards behind the page
export default function CodeParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const context = canvas.getContext("2d")!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;

    // Positions are fractions (0 to 1) of the screen, so resizing is easy
    const particles = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      size: 10 + Math.random() * 10,
      speed: 0.0002 + Math.random() * 0.0006,
      symbol: SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)],
    }));

    function draw() {
      canvas.width = window.innerWidth; // setting the size also clears the canvas
      canvas.height = window.innerHeight;
      context.fillStyle = "rgba(103, 232, 249, 0.22)";
      context.shadowColor = "#22d3ee";
      context.shadowBlur = 10;

      for (const p of particles) {
        context.font = `${p.size}px monospace`;
        context.fillText(p.symbol, p.x * canvas.width, p.y * canvas.height);
        p.y = p.y < 0 ? 1 : p.y - p.speed;
      }
      if (!still) frame = requestAnimationFrame(draw);
    }

    draw();
    // Stop the animation when the component is removed
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10" />;
}
