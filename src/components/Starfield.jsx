"use client";

import { useEffect, useRef } from "react";

export default function Starfield() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    let animationId;
    let stars = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      initStars();
    };

    const initStars = () => {
      const count = Math.floor(
        (canvas.width * canvas.height) / 4000
      );
      stars = Array.from(
        { length: count },
        () => ({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          radius: Math.random() * 1.2 + 0.3,
          opacity: Math.random() * 0.5 + 0.1,
          twinkleSpeed:
            Math.random() * 0.008 + 0.002,
          twinkleOffset:
            Math.random() * Math.PI * 2,
          drift: (Math.random() - 0.5) * 0.05,
        })
      );
    };

    const draw = (time) => {
      ctx.clearRect(
        0,
        0,
        canvas.width,
        canvas.height
      );

      for (const star of stars) {
        const twinkle = Math.sin(
          time * star.twinkleSpeed +
            star.twinkleOffset
        );
        const opacity =
          star.opacity + twinkle * 0.2;

        star.y += star.drift;
        star.x += star.drift * 0.3;

        if (star.y < 0) star.y = canvas.height;
        if (star.y > canvas.height) star.y = 0;
        if (star.x < 0) star.x = canvas.width;
        if (star.x > canvas.width) star.x = 0;

        ctx.beginPath();
        ctx.arc(
          star.x,
          star.y,
          star.radius,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0, Math.min(1, opacity))})`;
        ctx.fill();
      }

      animationId = requestAnimationFrame(draw);
    };

    resize();
    animationId = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener(
        "resize",
        resize
      );
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: -1 }}
      aria-hidden="true"
    />
  );
}
