import { useEffect, useRef, useState } from 'react';

interface GazePoint {
  x: number;  // 0-1 normalized
  y: number;  // 0-1 normalized
  t: number;  // timestamp ms
  weight?: number;
}

interface GazeHeatmapProps {
  gazePoints: GazePoint[];
  width?: number;
  height?: number;
}

type ViewMode = 'heatmap' | 'scatter' | 'trail';

export default function GazeHeatmap({
  gazePoints,
  width = 640,
  height = 360,
}: GazeHeatmapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('heatmap');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    if (gazePoints.length === 0) return;

    if (viewMode === 'heatmap') {
      drawHeatmap(ctx, width, height, gazePoints);
    } else if (viewMode === 'scatter') {
      drawScatter(ctx, width, height, gazePoints);
    } else {
      drawTrail(ctx, width, height, gazePoints);
    }
  }, [gazePoints, viewMode, width, height]);

  function drawHeatmap(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    points: GazePoint[]
  ) {
    // Draw base gradient
    const gradient = ctx.createRadialGradient(w * 0.5, h * 0.4, 0, w * 0.5, h * 0.4, Math.max(w, h) * 0.5);
    gradient.addColorStop(0, 'rgba(91, 200, 200, 0.0)');
    gradient.addColorStop(1, 'rgba(91, 200, 200, 0.0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Gaussian blur canvas for heat effect
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = w;
    tempCanvas.height = h;
    const tempCtx = tempCanvas.getContext('2d')!;

    // Draw each gaze point as a blurred circle
    points.forEach((pt) => {
      const x = pt.x * w;
      const y = pt.y * h;
      const weight = pt.weight ?? 1;
      const radius = 30 + weight * 20;

      const g = tempCtx.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, `rgba(91, 200, 200, ${0.6 * weight})`);
      g.addColorStop(0.4, `rgba(16, 185, 129, ${0.3 * weight})`);
      g.addColorStop(1, 'rgba(16, 185, 129, 0)');

      tempCtx.fillStyle = g;
      tempCtx.beginPath();
      tempCtx.arc(x, y, radius, 0, Math.PI * 2);
      tempCtx.fill();
    });

    // Apply blur via stack blur approximation
    const blurred = stackBlur(tempCtx.getImageData(0, 0, w, h), 20);
    ctx.putImageData(blurred, 0, 0);

    // Draw color scale overlay
    drawColorScale(ctx, w, h);
  }

  function drawScatter(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    points: GazePoint[]
  ) {
    points.forEach((pt) => {
      const x = pt.x * w;
      const y = pt.y * h;
      const weight = pt.weight ?? 1;
      const alpha = Math.min(1, 0.3 + weight * 0.7);
      const radius = 2 + weight * 6;

      // Outer glow
      const g = ctx.createRadialGradient(x, y, 0, x, y, radius * 2);
      g.addColorStop(0, `rgba(91, 200, 200, ${alpha})`);
      g.addColorStop(1, 'rgba(91, 200, 200, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, radius * 2, 0, Math.PI * 2);
      ctx.fill();

      // Inner dot
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function drawTrail(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    points: GazePoint[]
  ) {
    if (points.length < 2) return;

    // Draw lines connecting consecutive gaze points
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const alpha = Math.min(1, i / points.length) * 0.7;

      ctx.strokeStyle = `rgba(91, 200, 200, ${alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(prev.x * w, prev.y * h);
      ctx.lineTo(curr.x * w, curr.y * h);
      ctx.stroke();
    }

    // Draw dots at each point
    points.forEach((pt, i) => {
      const x = pt.x * w;
      const y = pt.y * h;
      const alpha = Math.min(1, (i + 1) / points.length);
      const radius = 2 + alpha * 4;

      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(91, 200, 200, ${alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.stroke();
    });
  }

  function drawColorScale(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const scaleX = w - 20;
    const scaleY = h * 0.6;
    const scaleH = h * 0.3;
    const scaleW = 12;

    const grad = ctx.createLinearGradient(0, scaleY + scaleH, 0, scaleY);
    grad.addColorStop(0, 'rgba(16, 185, 129, 0.2)');
    grad.addColorStop(0.5, 'rgba(91, 200, 200, 0.5)');
    grad.addColorStop(1, 'rgba(239, 68, 68, 0.8)');

    ctx.fillStyle = grad;
    ctx.fillRect(scaleX, scaleY, scaleW, scaleH);

    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(scaleX, scaleY, scaleW, scaleH);

    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('高', scaleX + scaleW + 4, scaleY + 8);
    ctx.fillText('低', scaleX + scaleW + 4, scaleY + scaleH);
  }

  function stackBlur(imageData: ImageData, radius: number): ImageData {
    const pixels = imageData.data;
    const w = imageData.width;
    const h = imageData.height;
    const div = radius + radius + 1;
    const widthMinus1 = w - 1;
    const heightMinus1 = h - 1;
    const result = new Uint8ClampedArray(pixels.length);

    // tsconfig uses strict: true — these are canvas pixel buffers, always initialized at runtime
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    let rsum: number, gsum: number, bsum: number, x: number, y: number, i: number, p: number, p1: number, p2: number, yp: number, yi = 0, yw = 0;
    const r = radius;
    const r1 = radius + 1;
    const pr = radius * 1; // just use radius for simplicity

    for (y = 0; y < h; y++) {
      rsum = gsum = bsum = 0;
      yi = y * w; yw = y * w;
      // Initialize p1, p2 before inner x loop (strict TS requires this)
      p1 = Math.min(0 + r1, widthMinus1) * 4;
      p2 = Math.max(0 - r, 0) * 4;
      for (i = -r; i <= r; i++) {
        p = (yi + Math.min(widthMinus1, Math.max(-i, 0))) * 4;
        rsum += pixels[p];
        gsum += pixels[p + 1];
        bsum += pixels[p + 2];
      }
      for (x = 0; x < w; x++) {
        if (y === 0) {
          p1 = Math.min(x + r1, widthMinus1) * 4;
          p2 = Math.max(x - r, 0) * 4;
        }

        rsum += pixels[p1] - pixels[p2];
        gsum += pixels[p1 + 1] - pixels[p2 + 1];
        bsum += pixels[p1 + 2] - pixels[p2 + 2];

        yi++;
      }
      yw = yw + w;
    }

    for (x = 0; x < w; x++) {
      rsum = gsum = bsum = 0;
      yp = -r * w;
      for (i = -r; i <= r; i++) {
        yi = Math.max(0, yp) + x;
        rsum += result[yi * 4];
        gsum += result[yi * 4 + 1];
        bsum += result[yi * 4 + 2];
        yp += w;
      }
      yi = x;
      for (y = 0; y < h; y++) {
        result[yi * 4] = Math.round(rsum / div);
        result[yi * 4 + 1] = Math.round(gsum / div);
        result[yi * 4 + 2] = Math.round(bsum / div);
        result[yi * 4 + 3] = pixels[yi * 4 + 3];

        p1 = x + Math.min(y + r1, heightMinus1) * w;
        p2 = x + Math.max(y - r, 0) * w;

        rsum += result[p1 * 4] - result[p2 * 4];
        gsum += result[p1 * 4 + 1] - result[p2 * 4 + 1];
        bsum += result[p1 * 4 + 2] - result[p2 * 4 + 2];

        yi += w;
      }
    }

    const out = new ImageData(w, h);
    out.data.set(result);
    return out;
  }

  // Compute focus regions from gaze points
  function computeFocusRegions(): Array<{ x: number; y: number; weight: number }> {
    if (gazePoints.length < 10) return [];
    const gridX = 4;
    const gridY = 3;
    const cells: number[][] = Array.from({ length: gridX * gridY }, () => []);

    gazePoints.forEach((pt) => {
      const gx = Math.min(gridX - 1, Math.floor(pt.x * gridX));
      const gy = Math.min(gridY - 1, Math.floor(pt.y * gridY));
      cells[gy * gridX + gx].push(pt.weight ?? 1);
    });

    return cells
      .map((cell, i) => ({
        x: ((i % gridX) + 0.5) / gridX,
        y: (Math.floor(i / gridX) + 0.5) / gridY,
        weight: cell.length > 0 ? cell.reduce((a, b) => a + b, 0) / cell.length : 0,
      }))
      .filter((c) => c.weight > 0)
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 3);
  }

  const focusRegions = computeFocusRegions();

  if (gazePoints.length === 0) {
    return (
      <div style={{
        width, height,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'var(--panel-soft)', borderRadius: 12,
        border: '1px solid var(--line)', color: 'var(--muted)', fontSize: 13,
      }}>
        暂无眼动数据，请开启摄像头开始采集
      </div>
    );
  }

  return (
    <div>
      {/* View mode toggles */}
      <div style={{
        display: 'flex', gap: 6, marginBottom: 10,
        padding: '6px 12px', borderRadius: 8,
        background: 'var(--panel-soft)', border: '1px solid var(--line)',
      }}>
        {([
          ['heatmap', '热力图'],
          ['scatter', '散点图'],
          ['trail', '轨迹线'],
        ] as [ViewMode, string][]).map(([mode, label]) => (
          <button
            key={mode}
            onClick={() => setViewMode(mode)}
            style={{
              padding: '4px 12px', borderRadius: 6,
              border: `1.5px solid ${viewMode === mode ? 'var(--primary)' : 'var(--line)'}`,
              background: viewMode === mode ? 'var(--primary-soft)' : 'transparent',
              color: viewMode === mode ? 'var(--primary)' : 'var(--muted)',
              fontSize: 12, fontWeight: 700, cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            {label}
          </button>
        ))}

        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>
            {gazePoints.length} 个采样点
          </span>
        </div>
      </div>

      {/* Canvas */}
      <div style={{
        borderRadius: 12, overflow: 'hidden',
        border: '1px solid var(--line)',
        boxShadow: 'var(--shadow-sm)',
        background: '#0a0a0f',
        display: 'inline-block',
      }}>
        <canvas
          ref={canvasRef}
          width={width}
          height={height}
          style={{ display: 'block' }}
        />
      </div>

      {/* Focus regions */}
      {focusRegions.length > 0 && (
        <div style={{
          marginTop: 10, padding: '8px 12px',
          borderRadius: 8, background: 'var(--panel-soft)',
          border: '1px solid var(--line)', fontSize: 12,
        }}>
          <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--text)' }}>
            视线焦点区域
          </div>
          {focusRegions.map((r, i) => (
            <div
              key={i}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                marginBottom: 4, color: 'var(--text-2)',
              }}
            >
              <span style={{
                color: 'var(--primary)', fontWeight: 900, minWidth: 20,
              }}>
                #{i + 1}
              </span>
              <div style={{
                flex: 1, height: 6, borderRadius: 3,
                background: 'var(--line)', overflow: 'hidden',
              }}>
                <div style={{
                  width: `${r.weight * 100}%`, height: '100%',
                  background: 'linear-gradient(90deg, var(--primary), #10B981)',
                  borderRadius: 3, transition: 'width 0.3s',
                }} />
              </div>
              <span style={{ color: 'var(--muted)', minWidth: 40, textAlign: 'right' }}>
                {Math.round(r.weight * 100)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
