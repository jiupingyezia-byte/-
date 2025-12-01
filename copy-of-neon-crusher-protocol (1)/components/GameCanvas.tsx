import React, { useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import { Ball, Particle, Shockwave, COLORS, GameStats, DEFAULT_TEXTS, Point } from '../types';
import { audioService } from '../services/audioService';

interface GameCanvasProps {
  onStatsUpdate: (stats: GameStats) => void;
  width: number;
  height: number;
}

export interface GameCanvasHandle {
  spawnBall: (text?: string) => void;
}

const GRAVITY = 0.35;
const FRICTION = 0.96;

export const GameCanvas = forwardRef<GameCanvasHandle, GameCanvasProps>(({ onStatsUpdate, width, height }, ref) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  
  // Game State Refs (Mutable for performance, preventing re-renders)
  const balls = useRef<Ball[]>([]);
  const particles = useRef<Particle[]>([]);
  const shockwaves = useRef<Shockwave[]>([]);
  const stats = useRef<GameStats>({ score: 0, hits: 0, combo: 0, fever: 0 });
  const comboTimer = useRef<number>(0);
  const shake = useRef<number>(0);
  const mouse = useRef<{ x: number; y: number; down: boolean }>({ x: 0, y: 0, down: false });
  const frame = useRef<number>(0);

  // Expose spawn method to parent
  useImperativeHandle(ref, () => ({
    spawnBall: (text?: string) => {
      spawnBall(text);
    }
  }));

  const spawnBall = (text?: string) => {
    audioService.playSpawn();
    const spawnX = width / 2;
    const spawnY = height / 3;

    let type: Ball['type'] = 'normal';
    if (Math.random() < 0.1) type = 'hard';
    if (Math.random() < 0.05) type = 'bonus';

    const txt = text || DEFAULT_TEXTS[Math.floor(Math.random() * DEFAULT_TEXTS.length)];
    
    // Ball Color Logic
    let color = Math.random() > 0.5 ? COLORS.accent : COLORS.secondary;
    let radius = 35 + Math.random() * 15;
    let health = 1;

    if (type === 'hard') {
      health = 3;
      color = COLORS.danger;
      radius += 10;
    } else if (type === 'bonus') {
      health = 1;
      color = COLORS.primary;
    }

    const newBall: Ball = {
      id: Math.random().toString(36).substr(2, 9),
      x: spawnX,
      y: spawnY,
      vx: (Math.random() - 0.5) * 12,
      vy: (Math.random() - 0.5) * 12,
      radius,
      angle: 0,
      vAngle: (Math.random() - 0.5) * 0.1,
      text: txt,
      type,
      color,
      health,
      maxHealth: health
    };

    balls.current.push(newBall);

    // Spawn Effect
    for (let i = 0; i < 5; i++) {
      particles.current.push({
        id: Math.random().toString(),
        x: spawnX,
        y: spawnY,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        life: 1.0,
        decay: 0.05,
        size: 2,
        color: COLORS.white,
        type: 'text',
        text: Math.random() > 0.5 ? "0" : "1"
      });
    }
  };

  const explode = (x: number, y: number, color: string, intensity = 1) => {
    // Particles
    const count = 20 * intensity;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 10 + 2;
      particles.current.push({
        id: Math.random().toString(),
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
        decay: Math.random() * 0.03 + 0.01,
        size: Math.random() * 3 + 1,
        color,
        type: Math.random() > 0.5 ? 'line' : 'dot',
        angle: 0
      });
    }
    
    // Shockwave
    shockwaves.current.push({
      id: Math.random().toString(),
      x,
      y,
      radius: 10,
      maxRadius: 150 * intensity,
      color,
      width: 10,
      life: 1.0
    });
    
    // Camera Shake
    shake.current = 15 * intensity;
  };

  const handleHit = (ballIndex: number) => {
    const ball = balls.current[ballIndex];
    ball.health--;

    if (ball.health > 0) {
      // Hit but not destroyed
      shake.current = 5;
      audioService.playGlass();
      // Small particles
      for(let i=0; i<5; i++) {
         particles.current.push({
            id: Math.random().toString(),
            x: ball.x,
            y: ball.y,
            vx: (Math.random() - 0.5) * 5,
            vy: (Math.random() - 0.5) * 5,
            life: 0.8,
            decay: 0.05,
            size: 2,
            color: ball.color,
            type: 'dot'
         });
      }
      return;
    }

    // Destroyed
    balls.current.splice(ballIndex, 1);
    
    // Scoring
    let points = 10;
    if (ball.type === 'hard') points = 50;
    
    if (ball.type === 'bonus') {
      points = 100;
      stats.current.fever += 30;
      audioService.playPowerUp();
      explode(ball.x, ball.y, COLORS.primary, 2);
    } else {
      audioService.playImpact();
      explode(ball.x, ball.y, ball.color, 1);
    }

    // Update Stats
    stats.current.combo++;
    comboTimer.current = 90; // 1.5s @ 60fps
    const multiplier = Math.floor(stats.current.combo / 5) + 1;
    stats.current.score += points * multiplier;
    stats.current.hits++;
    stats.current.fever = Math.min(100, stats.current.fever + 5);

    // Sync stats to UI
    onStatsUpdate({ ...stats.current });
  };

  const checkInput = (x: number, y: number) => {
    // Reverse loop to hit top balls first
    for (let i = balls.current.length - 1; i >= 0; i--) {
      const b = balls.current[i];
      const dist = Math.sqrt((x - b.x)**2 + (y - b.y)**2);
      
      // Hit detection with generous padding
      if (dist < b.radius + 15) {
        handleHit(i);
        return true; 
      }
    }
    return false;
  };

  const drawGrid = (ctx: CanvasRenderingContext2D) => {
    const t = frame.current * 0.5;
    ctx.save();
    ctx.strokeStyle = "rgba(191, 0, 255, 0.1)";
    ctx.lineWidth = 1;
    
    // Vertical
    for (let i = 0; i < width; i += 80) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, height);
      ctx.stroke();
    }
    
    // Horizontal scanline
    const scanY = (frame.current * 2) % height;
    ctx.beginPath();
    ctx.strokeStyle = "rgba(0, 243, 255, 0.1)";
    ctx.moveTo(0, scanY);
    ctx.lineTo(width, scanY);
    ctx.stroke();
    ctx.restore();
  };

  const update = () => {
    frame.current++;
    
    // Decay Fever
    if (stats.current.fever > 0) {
      stats.current.fever = Math.max(0, stats.current.fever - 0.15);
      if (frame.current % 10 === 0) onStatsUpdate({ ...stats.current }); // Sync fever occasionally
    }

    // Combo Timer
    if (comboTimer.current > 0) {
      comboTimer.current--;
      if (comboTimer.current === 0) {
        stats.current.combo = 0;
        onStatsUpdate({ ...stats.current });
      }
    }

    // Shake Decay
    let shakeX = 0, shakeY = 0;
    if (shake.current > 0) {
      shakeX = (Math.random() - 0.5) * shake.current;
      shakeY = (Math.random() - 0.5) * shake.current;
      shake.current *= 0.9;
      if (shake.current < 0.5) shake.current = 0;
    }

    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;

    // --- DRAW START ---
    
    // Clear & Trail
    ctx.fillStyle = "rgba(5, 5, 5, 0.25)";
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    ctx.translate(shakeX, shakeY);

    drawGrid(ctx);

    // 1. Shockwaves
    for (let i = shockwaves.current.length - 1; i >= 0; i--) {
      const sw = shockwaves.current[i];
      sw.radius += 8;
      sw.life -= 0.04;
      sw.width -= 0.15;
      
      if (sw.life <= 0) {
        shockwaves.current.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = Math.max(0.1, sw.width);
      ctx.globalAlpha = sw.life;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Balls
    balls.current.forEach(ball => {
      // Physics
      ball.vy += GRAVITY;
      ball.vx *= FRICTION;
      ball.x += ball.vx;
      ball.y += ball.vy;
      ball.angle += ball.vAngle;

      // Gravity Gun Effect
      if (mouse.current.down) {
        const dx = ball.x - mouse.current.x;
        const dy = ball.y - mouse.current.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        if (dist < 250) {
          const force = (250 - dist) * 0.005;
          ball.vx += dx * force;
          ball.vy += dy * force;
        }
      }

      // Bounds
      if (ball.x + ball.radius > width) { ball.x = width - ball.radius; ball.vx *= -0.8; }
      if (ball.x - ball.radius < 0) { ball.x = ball.radius; ball.vx *= -0.8; }
      if (ball.y + ball.radius > height) { 
          ball.y = height - ball.radius; 
          ball.vy *= -0.6; 
          if (Math.abs(ball.vy) < GRAVITY * 2) ball.vy = 0;
      }
      if (ball.y - ball.radius < 0) { ball.y = ball.radius; ball.vy *= -0.6; }

      // Draw Ball
      ctx.save();
      ctx.translate(ball.x, ball.y);
      ctx.rotate(ball.angle);

      // Glow
      ctx.shadowColor = ball.color;
      ctx.shadowBlur = 20;

      ctx.beginPath();
      if (ball.type === 'hard') {
        // Octagon
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8;
          ctx.lineTo(Math.cos(a) * ball.radius, Math.sin(a) * ball.radius);
        }
        ctx.closePath();
      } else {
        ctx.arc(0, 0, ball.radius, 0, Math.PI * 2);
      }
      
      ctx.strokeStyle = ball.color;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = ball.color + "22"; // Hex transparency
      ctx.fill();

      // Inner Tech Circle
      ctx.beginPath();
      ctx.arc(0, 0, ball.radius * 0.8, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255,255,255,0.3)";
      ctx.lineWidth = 1;
      ctx.stroke();

      // Text
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#fff";
      ctx.font = `700 ${ball.radius * 0.45}px 'Noto Sans SC', 'Space Mono', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ball.text, 0, 0);

      // Health Bar
      if (ball.type === 'hard') {
        const hW = 40;
        const hY = ball.radius + 10;
        ctx.fillStyle = "#333";
        ctx.fillRect(-hW/2, hY, hW, 4);
        ctx.fillStyle = COLORS.danger;
        ctx.fillRect(-hW/2, hY, hW * (ball.health / ball.maxHealth), 4);
      }

      ctx.restore();
    });

    // 3. Particles
    for (let i = particles.current.length - 1; i >= 0; i--) {
      const p = particles.current[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1;
      p.life -= p.decay;
      
      if (p.life <= 0) {
        particles.current.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;

      if (p.type === 'text') {
        ctx.font = "10px 'Space Mono'";
        ctx.fillText(p.text || "0", p.x, p.y);
      } else if (p.type === 'line') {
        const angle = Math.atan2(p.vy, p.vx);
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.fillRect(0, 0, p.size * 4, 2);
      } else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    
    // Mouse Trail
    if (mouse.current.down) {
      ctx.beginPath();
      ctx.arc(mouse.current.x, mouse.current.y, 25, 0, Math.PI*2);
      ctx.strokeStyle = `rgba(255, 255, 255, 0.3)`;
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
    
    requestRef.current = requestAnimationFrame(update);
  };

  useEffect(() => {
    requestRef.current = requestAnimationFrame(update);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [width, height]); // Re-start loop if size changes

  // Input Handlers
  const handleStart = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    
    mouse.current.x = x;
    mouse.current.y = y;
    mouse.current.down = true;
    
    checkInput(x, y);
    audioService.resume(); // Ensure AudioContext starts
  };

  const handleMove = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    mouse.current.x = clientX - rect.left;
    mouse.current.y = clientY - rect.top;
  };

  const handleEnd = () => {
    mouse.current.down = false;
  };

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute top-0 left-0 cursor-crosshair"
      onMouseDown={(e) => handleStart(e.clientX, e.clientY)}
      onMouseMove={(e) => handleMove(e.clientX, e.clientY)}
      onMouseUp={handleEnd}
      onMouseLeave={handleEnd}
      onTouchStart={(e) => {
        // e.preventDefault(); // Handled by CSS touch-action: none
        for(let i=0; i<e.touches.length; i++) {
           handleStart(e.touches[i].clientX, e.touches[i].clientY);
        }
      }}
      onTouchMove={(e) => {
        if(e.touches.length > 0) handleMove(e.touches[0].clientX, e.touches[0].clientY);
      }}
      onTouchEnd={handleEnd}
    />
  );
});

GameCanvas.displayName = 'GameCanvas';