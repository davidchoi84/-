import React, { useRef, useEffect, useCallback, useMemo } from 'react';
import { GameState, Player, Obstacle, BonusItem, ObstacleType } from '../types';

interface GameEngineProps {
  gameState: GameState;
  onGameOver: (score: number) => void;
  onGameClear: (score: number) => void;
  onTriggerQuiz: () => void;
  updateScore: React.Dispatch<React.SetStateAction<number>>;
  isInvincibleExternal: boolean;
  setIsInvincibleExternal: React.Dispatch<React.SetStateAction<boolean>>;
}

const GameEngine: React.FC<GameEngineProps> = ({
  gameState,
  onGameOver,
  onGameClear,
  onTriggerQuiz,
  updateScore,
  isInvincibleExternal,
  setIsInvincibleExternal,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameIdRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);
  const gameSpeedRef = useRef<number>(6);
  const frameCountRef = useRef<number>(0);
  const invincibleTimerRef = useRef<number>(0);

  const playerRef = useRef<Player>({
    x: 100,
    y: 0,
    width: 50,
    height: 60,
    dy: 0,
    jumpPower: -16,
    gravity: 0.8,
    grounded: false,
  });

  const obstaclesRef = useRef<Obstacle[]>([]);
  const itemsRef = useRef<BonusItem[]>([]);

  // Static stars
  const stars = useMemo(() => {
    return Array.from({ length: 80 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.6, // Only in upper half
      size: Math.random() * 2 + 1,
      blink: Math.random() * Math.PI,
    }));
  }, []);

  const resetEngine = useCallback(() => {
    scoreRef.current = 0;
    gameSpeedRef.current = 6;
    frameCountRef.current = 0;
    invincibleTimerRef.current = 0;
    obstaclesRef.current = [];
    itemsRef.current = [];
    playerRef.current.dy = 0;
    playerRef.current.grounded = false;
    setIsInvincibleExternal(false);
  }, [setIsInvincibleExternal]);

  const handleJump = useCallback(() => {
    if (gameState === GameState.PLAYING && playerRef.current.grounded) {
      playerRef.current.dy = playerRef.current.jumpPower;
      playerRef.current.grounded = false;
    }
  }, [gameState]);

  const onCanvasInteraction = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    handleJump();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        handleJump();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleJump]);

  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const groundY = canvas.height - 100;
      playerRef.current.y = groundY - playerRef.current.height;
    }
  }, []);

  useEffect(() => {
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [resizeCanvas]);

  const checkCollision = (p: Player, obj: { x: number; y: number; width: number; height: number }) => {
    const padding = 12;
    return (
      p.x + padding < obj.x + obj.width &&
      p.x + p.width - padding > obj.x &&
      p.y + padding < obj.y + obj.height &&
      p.y + p.height - padding > obj.y
    );
  };

  const drawBackground = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    // Night sky gradient
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#020617');
    grad.addColorStop(0.5, '#1e1b4b');
    grad.addColorStop(1, '#312e81');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Stars
    stars.forEach(star => {
      const opacity = 0.3 + Math.abs(Math.sin(Date.now() / 1000 + star.blink)) * 0.7;
      ctx.fillStyle = `rgba(255, 255, 255, ${opacity})`;
      ctx.beginPath();
      ctx.arc(star.x * canvas.width, star.y * canvas.height, star.size, 0, Math.PI * 2);
      ctx.fill();
    });

    // Moon
    ctx.save();
    ctx.translate(canvas.width - 150, 100);
    ctx.fillStyle = '#fef3c7';
    ctx.shadowBlur = 40;
    ctx.shadowColor = '#fbbf24';
    ctx.beginPath();
    ctx.arc(0, 0, 60, 0, Math.PI * 2);
    ctx.fill();
    // Shadow of moon to make it crescent
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(-20, -10, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  const drawMoses = (ctx: CanvasRenderingContext2D, p: Player, invincible: boolean) => {
    ctx.save();
    
    if (invincible) {
      ctx.shadowBlur = 25;
      ctx.shadowColor = '#fbbf24';
      ctx.globalAlpha = 0.7 + Math.sin(Date.now() / 100) * 0.3;
    }

    const centerX = p.x + p.width / 2;
    const centerY = p.y + p.height / 2 - 5;

    // Staff
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(p.x + p.width + 5, p.y - 10);
    ctx.lineTo(p.x + p.width + 5, p.y + p.height + 5);
    ctx.stroke();

    // Beard
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(centerX - 18, centerY + 5);
    ctx.quadraticCurveTo(centerX, centerY + 45, centerX + 18, centerY + 5);
    ctx.fill();

    // Face
    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(centerX, centerY - 5, 20, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(centerX - 8, centerY - 8, 3, 0, Math.PI * 2);
    ctx.arc(centerX + 8, centerY - 8, 3, 0, Math.PI * 2);
    ctx.fill();

    // Headpiece (Red Robe style)
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(centerX - 22, centerY - 25, 44, 10);

    ctx.restore();
  };

  const drawObstacle = (ctx: CanvasRenderingContext2D, obs: Obstacle) => {
    ctx.save();
    if (obs.type === 'PYRAMID') {
      ctx.fillStyle = obs.color;
      ctx.beginPath();
      ctx.moveTo(obs.x, obs.y + obs.height);
      ctx.lineTo(obs.x + obs.width / 2, obs.y);
      ctx.lineTo(obs.x + obs.width, obs.y + obs.height);
      ctx.closePath();
      ctx.fill();
    } else if (obs.type === 'ROCK') {
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.ellipse(obs.x + obs.width / 2, obs.y + obs.height / 2, obs.width / 2, obs.height / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#475569';
      ctx.stroke();
    } else if (obs.type === 'WOLF') {
      // Very simple wolf silhouette
      ctx.fillStyle = '#451a03';
      const ox = obs.x;
      const oy = obs.y;
      const ow = obs.width;
      const oh = obs.height;
      // Body
      ctx.fillRect(ox + ow * 0.2, oy + oh * 0.4, ow * 0.6, oh * 0.5);
      // Head
      ctx.fillRect(ox, oy + oh * 0.2, ow * 0.35, oh * 0.35);
      // Ears
      ctx.beginPath();
      ctx.moveTo(ox, oy + oh * 0.2);
      ctx.lineTo(ox + ow * 0.1, oy);
      ctx.lineTo(ox + ow * 0.2, oy + oh * 0.2);
      ctx.fill();
      // Legs
      ctx.fillRect(ox + ow * 0.2, oy + oh * 0.9, ow * 0.1, oh * 0.1);
      ctx.fillRect(ox + ow * 0.7, oy + oh * 0.9, ow * 0.1, oh * 0.1);
      // Eye
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(ox + ow * 0.1, oy + oh * 0.35, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };

  const drawItem = (ctx: CanvasRenderingContext2D, item: BonusItem) => {
    ctx.save();
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#60a5fa';
    ctx.fillStyle = '#3b82f6';
    const cx = item.x + item.width / 2;
    const cy = item.y + item.height / 2;
    const t = 8;
    const l = 26;
    // Drawing a cross
    ctx.fillRect(cx - t / 2, cy - l / 2, t, l);
    ctx.fillRect(cx - l / 2, cy - l / 2 + 6, l, t);
    ctx.restore();
  };

  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    if (gameState === GameState.PLAYING) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const groundY = canvas.height - 100;

      drawBackground(ctx, canvas);

      // Ground
      ctx.fillStyle = '#451a03';
      ctx.fillRect(0, groundY, canvas.width, 100);

      // Player physics
      playerRef.current.dy += playerRef.current.gravity;
      playerRef.current.y += playerRef.current.dy;

      if (playerRef.current.y + playerRef.current.height > groundY) {
        playerRef.current.y = groundY - playerRef.current.height;
        playerRef.current.dy = 0;
        playerRef.current.grounded = true;
      }

      // Invincibility
      if (isInvincibleExternal) {
        invincibleTimerRef.current++;
        if (invincibleTimerRef.current > 180) {
          setIsInvincibleExternal(false);
          invincibleTimerRef.current = 0;
        }
      }

      // Spawning
      frameCountRef.current++;
      if (frameCountRef.current % Math.max(60, Math.floor(120 - gameSpeedRef.current * 2)) === 0) {
        const r = Math.random();
        let type: ObstacleType = 'PYRAMID';
        let color = '#d97706';
        if (r > 0.6) { type = 'ROCK'; }
        else if (r > 0.3) { type = 'WOLF'; }

        obstaclesRef.current.push({
          x: canvas.width,
          y: type === 'WOLF' ? groundY - 50 : groundY - 45,
          width: type === 'WOLF' ? 60 : 45,
          height: 45,
          type,
          color,
          markedForDeletion: false,
        });
      }

      if (frameCountRef.current % 400 === 0) {
        itemsRef.current.push({
          x: canvas.width,
          y: groundY - 140 - Math.random() * 60,
          width: 35,
          height: 35,
          markedForDeletion: false,
        });
      }

      // Obstacles
      obstaclesRef.current.forEach(obs => {
        obs.x -= gameSpeedRef.current;
        drawObstacle(ctx, obs);
        if (!isInvincibleExternal && checkCollision(playerRef.current, obs)) {
          onGameOver(scoreRef.current);
        }
        if (obs.x + obs.width < 0) obs.markedForDeletion = true;
      });

      // Items
      itemsRef.current.forEach(item => {
        item.x -= gameSpeedRef.current;
        drawItem(ctx, item);
        if (checkCollision(playerRef.current, item)) {
          item.markedForDeletion = true;
          onTriggerQuiz();
        }
        if (item.x + item.width < 0) item.markedForDeletion = true;
      });

      obstaclesRef.current = obstaclesRef.current.filter(o => !o.markedForDeletion);
      itemsRef.current = itemsRef.current.filter(i => !i.markedForDeletion);

      scoreRef.current += 1;
      updateScore(scoreRef.current);
      gameSpeedRef.current += 0.001;

      drawMoses(ctx, playerRef.current, isInvincibleExternal);
    }
    frameIdRef.current = requestAnimationFrame(gameLoop);
  }, [gameState, onGameOver, onTriggerQuiz, updateScore, isInvincibleExternal, setIsInvincibleExternal, stars]);

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      resetEngine();
    }
    frameIdRef.current = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(frameIdRef.current);
  }, [gameState, gameLoop, resetEngine]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full cursor-pointer touch-none"
      onMouseDown={onCanvasInteraction}
      onTouchStart={onCanvasInteraction}
    />
  );
};

export default GameEngine;
