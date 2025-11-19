'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

type RecorderState = 'idle' | 'recording' | 'processing';

const CANVAS_WIDTH = 960;
const CANVAS_HEIGHT = 540;
const LOOP_DURATION_MS = 6000;
const FRAME_RATE = 60;

const easeInOut = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * (2 * t - 1));

export default function HomePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number>();
  const [recorderState, setRecorderState] = useState<RecorderState>('idle');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const roadColorStops = useMemo(
    () => [
      { offset: 0, color: '#1f2937' },
      { offset: 1, color: '#111827' }
    ],
    []
  );

  const skyColorStops = useMemo(
    () => [
      { offset: 0, color: '#0f172a' },
      { offset: 0.6, color: '#1d4ed8' },
      { offset: 1, color: '#9333ea' }
    ],
    []
  );

  const drawBackground = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      const skyGradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      skyColorStops.forEach(({ offset, color }) => skyGradient.addColorStop(offset, color));
      ctx.fillStyle = skyGradient;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      const skylineHeight = CANVAS_HEIGHT * 0.45;
      ctx.fillStyle = '#0b1120';
      for (let i = 0; i < 14; i += 1) {
        const width = 40 + Math.random() * 70;
        const x = i * 75 + (Math.sin(Date.now() * 0.0003 + i) * 15);
        const h = skylineHeight - Math.random() * 120;
        ctx.fillRect(x, skylineHeight - h, width, h);
      }

      const roadGradient = ctx.createLinearGradient(0, CANVAS_HEIGHT * 0.55, 0, CANVAS_HEIGHT);
      roadColorStops.forEach(({ offset, color }) => roadGradient.addColorStop(offset, color));
      ctx.fillStyle = roadGradient;
      ctx.fillRect(0, CANVAS_HEIGHT * 0.55, CANVAS_WIDTH, CANVAS_HEIGHT * 0.45);

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 6;
      ctx.setLineDash([40, 30]);
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_HEIGHT * 0.75);
      ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT * 0.75);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    [roadColorStops, skyColorStops]
  );

  const drawCar = useCallback((ctx: CanvasRenderingContext2D, t: number) => {
    const normalized = (t % LOOP_DURATION_MS) / LOOP_DURATION_MS;
    const eased = easeInOut(normalized);
    const carX = eased * (CANVAS_WIDTH + 400) - 200;
    const carY = CANVAS_HEIGHT * 0.65;

    ctx.save();
    ctx.translate(carX, carY);

    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(0, -40);
    ctx.lineTo(200, -40);
    ctx.quadraticCurveTo(240, -20, 220, 20);
    ctx.lineTo(-10, 20);
    ctx.quadraticCurveTo(-40, -10, 0, -40);
    ctx.fill();

    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.moveTo(40, -40);
    ctx.lineTo(160, -40);
    ctx.lineTo(150, -70);
    ctx.lineTo(70, -70);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(50, -40);
    ctx.lineTo(100, -40);
    ctx.lineTo(100, -68);
    ctx.lineTo(70, -68);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(110, -40);
    ctx.lineTo(155, -40);
    ctx.lineTo(145, -68);
    ctx.lineTo(110, -68);
    ctx.closePath();
    ctx.fill();

    const headBob = Math.sin((t / 200) * Math.PI) * 4;
    ctx.save();
    ctx.translate(115, -68 + headBob);
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -12, 12, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.ellipse(0, -28, 18, 10, 0, Math.PI, 2 * Math.PI);
    ctx.fill();

    ctx.fillStyle = '#1f2937';
    ctx.fillRect(-6, -12, 12, 18);
    ctx.restore();

    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(50, 20, 28, 0, Math.PI * 2);
    ctx.arc(170, 20, 28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#1f2937';
    ctx.beginPath();
    ctx.arc(50, 20, 26, 0, Math.PI * 2);
    ctx.arc(170, 20, 26, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }, []);

  const draw = useCallback(
    (timestamp: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return;
      }

      drawBackground(ctx);
      drawCar(ctx, timestamp);
      setProgress(((timestamp % LOOP_DURATION_MS) / LOOP_DURATION_MS) * 100);
    },
    [drawBackground, drawCar]
  );

  useEffect(() => {
    let start: number | null = null;
    const animate = (time: number) => {
      if (start === null) {
        start = time;
      }
      const elapsed = time - start;
      draw(elapsed);
      animationFrameRef.current = requestAnimationFrame(animate);
    };
    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [draw]);

  const handleRecord = useCallback(() => {
    if (!canvasRef.current || recorderState !== 'idle') {
      return;
    }

    const stream = canvasRef.current.captureStream(FRAME_RATE);
    const mimeType = 'video/webm;codecs=vp9';
    const recorder = new MediaRecorder(stream, { mimeType });
    const chunks: Blob[] = [];

    const cleanup = () => {
      stream.getTracks().forEach((track) => track.stop());
      setRecorderState('idle');
    };

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    recorder.onerror = () => {
      cleanup();
    };

    recorder.onstop = () => {
      setRecorderState('processing');
      const blob = new Blob(chunks, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      setVideoUrl((prev) => {
        if (prev) {
          URL.revokeObjectURL(prev);
        }
        return url;
      });
      cleanup();
    };

    setRecorderState('recording');
    recorder.start();

    setTimeout(() => {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    }, LOOP_DURATION_MS);
  }, [recorderState]);

  const downloadName = useMemo(() => `boy-driving-lamborghini-${Date.now()}.webm`, []);

  return (
    <main
      style={{
        width: '100%',
        maxWidth: '1200px',
        padding: '2rem',
        display: 'grid',
        gap: '2rem'
      }}
    >
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '2rem'
        }}
      >
        <div
          style={{
            background: 'rgba(15, 23, 42, 0.75)',
            borderRadius: '1rem',
            padding: '1.5rem',
            boxShadow: '0 20px 45px rgba(15, 23, 42, 0.45)'
          }}
        >
          <h1
            style={{
              fontSize: '2.25rem',
              fontWeight: 700,
              marginBottom: '0.75rem',
              color: '#f9fafb'
            }}
          >
            Lamborghini Ride Synthesizer
          </h1>
          <p style={{ lineHeight: 1.7, color: '#cbd5f5', marginBottom: '1.5rem' }}>
            Render a stylized night-time cruise of a young driver racing a Lamborghini through a neon
            skyline. Click record to capture a 6 second looping WebM video directly in your browser.
          </p>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '1rem'
            }}
          >
            <button
              onClick={handleRecord}
              disabled={recorderState !== 'idle'}
              style={{
                padding: '0.9rem 1.8rem',
                borderRadius: '999px',
                background:
                  recorderState === 'recording'
                    ? 'linear-gradient(135deg, #f43f5e, #f97316)'
                    : 'linear-gradient(135deg, #22d3ee, #6366f1)',
                color: '#0f172a',
                fontWeight: 700,
                letterSpacing: '0.04em',
                transition: 'transform 0.2s ease',
                opacity: recorderState === 'idle' ? 1 : 0.7
              }}
            >
              {recorderState === 'idle' && 'Record Video'}
              {recorderState === 'recording' && 'Recording…'}
              {recorderState === 'processing' && 'Processing…'}
            </button>
            {videoUrl && (
              <a
                href={videoUrl}
                download={downloadName}
                style={{
                  padding: '0.9rem 1.8rem',
                  borderRadius: '999px',
                  border: '1px solid rgba(148, 163, 184, 0.4)',
                  color: '#f8fafc',
                  textDecoration: 'none',
                  fontWeight: 600
                }}
              >
                Download Video
              </a>
            )}
          </div>
          <div
            style={{
              marginTop: '1.5rem',
              height: '8px',
              width: '100%',
              borderRadius: '999px',
              background: 'rgba(148, 163, 184, 0.2)',
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                width: `${progress}%`,
                height: '100%',
                background: 'linear-gradient(135deg, #38bdf8, #a855f7)',
                transition: 'width 100ms linear'
              }}
            />
          </div>
        </div>
        <div
          style={{
            display: 'grid',
            gap: '1rem',
            justifyItems: 'center'
          }}
        >
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            style={{
              width: '100%',
              borderRadius: '1.5rem',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              boxShadow: '0 30px 65px rgba(15, 23, 42, 0.45)'
            }}
          />
          {videoUrl && (
            <video
              controls
              loop
              style={{
                width: '100%',
                borderRadius: '1rem',
                border: '1px solid rgba(148, 163, 184, 0.2)'
              }}
            >
              <source src={videoUrl} type="video/webm" />
              Your browser does not support the video tag.
            </video>
          )}
        </div>
      </section>
      <footer
        style={{
          textAlign: 'center',
          color: 'rgba(226, 232, 240, 0.75)',
          fontSize: '0.875rem'
        }}
      >
        Crafted with canvas animation and WebM recording. Enjoy the ride!
      </footer>
    </main>
  );
}
