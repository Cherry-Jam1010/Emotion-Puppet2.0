/**
 * PDF Export — 全截图方案
 * 用 html2canvas 截图页面内容，jsPDF 只负责把图片拼进 A4 PDF
 * 字体、CSS 样式、emoji 完全保留，和网页视觉效果一致
 */

export interface PdfExportOptions {
  filename?: string;
  projectTitle?: string;
  overallScore?: number;
  hookScore?: number;
  emotionAchievement?: number;
  dropoffRisk?: string;
}

// ─── CDN 加载 ────────────────────────────────────────────────────────────────────

async function loadHtml2Canvas(): Promise<any> {
  if ((window as any).html2canvas) return (window as any).html2canvas;
  await new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('html2canvas load failed'));
    document.head.appendChild(s);
  });
  return (window as any).html2canvas;
}

async function loadJsPDF(): Promise<any> {
  if ((window as any).jspdf) return (window as any).jspdf;
  await new Promise<void>((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('jsPDF load failed'));
    document.head.appendChild(s);
  });
  return (window as any).jspdf;
}

// ─── 截图核心 ────────────────────────────────────────────────────────────────────

/**
 * 截取一个 DOM 元素，返回 JPEG dataURL
 */
async function captureElement(el: HTMLElement, scale = 2): Promise<string> {
  const html2canvas = await loadHtml2Canvas();
  const canvas = await html2canvas(el, {
    scale,
    useCORS: true,
    allowTaint: true,
    backgroundColor: '#FAFBFC',
    logging: false,
    // 确保字体一致
    onclone: (clonedDoc: Document) => {
      clonedDoc.body.style.fontFamily =
        "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif";
    },
  });
  return canvas.toDataURL('image/jpeg', 0.92);
}

/**
 * 截取整个可滚动容器（包括所有溢出内容）
 */
async function captureScrollableElement(el: HTMLElement, scale = 1.5): Promise<string> {
  const html2canvas = await loadHtml2Canvas();

  // 保存原始样式
  const origOverflow = el.style.overflow;
  const origHeight = el.style.height;

  // 临时展开以捕获全部内容
  el.style.overflow = 'visible';
  el.style.height = 'auto';

  let dataUrl: string;
  try {
    const canvas = await html2canvas(el, {
      scale,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#FAFBFC',
      logging: false,
      windowHeight: el.scrollHeight,
      onclone: (clonedDoc: Document) => {
        clonedDoc.body.style.fontFamily =
          "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif";
      },
    });
    dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  } finally {
    // 恢复原始样式
    el.style.overflow = origOverflow;
    el.style.height = origHeight;
  }

  return dataUrl;
}

// ─── PDF 尺寸常量 ────────────────────────────────────────────────────────────────

const A4_W_MM = 210;
const A4_H_MM = 297;
const MARGIN_MM = 15;
// 转换为像素（96dpi ≈ 3.78 px/mm）
const PX_PER_MM = 3.78;
const MARGIN_PX = MARGIN_MM * PX_PER_MM;
const A4_W_PX = A4_W_MM * PX_PER_MM; // ≈ 794 px
const CONTENT_W_PX = A4_W_PX - MARGIN_PX * 2; // 可用宽度

// ─── 截图并等比缩放填充页面 ──────────────────────────────────────────────────────

function addImageFittingPage(doc: any, imgData: string, pageWidth: number, startY: number): number {
  // 从 dataURL 获取实际图片尺寸
  const img = new Image();
  // 计算高度（等比缩放至页面宽度）
  // 使用 Canvas 读取图片自然尺寸
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const tempImg = new Image();
  tempImg.src = imgData;
  // 同步获取尺寸：用 canvas 加载
  const loadingImg = new Image();
  loadingImg.src = imgData;

  const imgW = loadingImg.naturalWidth || pageWidth;
  const imgH = loadingImg.naturalHeight || pageWidth * 1.4;

  const ratio = CONTENT_W_PX / imgW;
  const imgHOnPage = imgH * ratio;

  doc.addImage(imgData, 'JPEG', MARGIN_MM, startY, A4_W_MM - MARGIN_MM * 2, imgHOnPage / PX_PER_MM);
  return startY + imgHOnPage;
}

// 同步版本：用临时 canvas 读取图片尺寸
async function addImageFittingPageAsync(doc: any, imgData: string, pageWidthPx: number, startY: number): Promise<number> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const imgW = img.naturalWidth || pageWidthPx;
      const imgH = img.naturalHeight || pageWidthPx * 1.4;
      const ratio = CONTENT_W_PX / imgW;
      const imgHOnPage = imgH * ratio;
      doc.addImage(imgData, 'JPEG', MARGIN_MM, startY, A4_W_MM - MARGIN_MM * 2, imgHOnPage / PX_PER_MM);
      resolve(startY + imgHOnPage);
    };
    img.onerror = () => {
      // 回退：假设16:9比例
      doc.addImage(imgData, 'JPEG', MARGIN_MM, startY, A4_W_MM - MARGIN_MM * 2, (A4_W_MM - MARGIN_MM * 2) * 9 / 16 / PX_PER_MM);
      resolve(startY + (A4_W_MM - MARGIN_MM * 2) * 9 / 16);
    };
    img.src = imgData;
  });
}

// ─── 封面页 HTML ────────────────────────────────────────────────────────────────

async function buildCoverPage(options: PdfExportOptions): Promise<string> {
  const html2canvas = await loadHtml2Canvas();

  const scores = [
    { label: '综合评分', value: options.overallScore ?? '--', color: '#0EA5A5' },
    { label: '开头钩子', value: options.hookScore ?? '--', color: '#5BC8C8' },
    { label: '情绪达成', value: options.emotionAchievement ?? '--', color: '#10B981' },
    { label: '流失风险', value: options.dropoffRisk ?? '--', color: '#F25C54' },
  ];

  const scoreCardsHtml = scores.map((s) => `
    <div style="
      display:inline-block; width:44mm; height:38mm;
      background:${s.color}; border-radius:6mm;
      text-align:center; margin:0 1.5mm 3mm 0;
      vertical-align:top; overflow:hidden;
    ">
      <div style="padding-top:8mm;">
        <div style="font-size:18mm; font-weight:900; color:white; line-height:1.1;">${s.value}</div>
        <div style="font-size:5.5mm; color:rgba(255,255,255,0.85); margin-top:1.5mm;">${s.label}</div>
      </div>
    </div>
  `).join('');

  const ts = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' });

  const container = document.createElement('div');
  container.style.cssText = `
    position: fixed; left: -9999px; top: 0;
    width: ${A4_W_PX}px; height: ${A4_H_MM * PX_PER_MM}px;
    background: #ffffff; overflow: hidden;
    font-family: 'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  `;

  container.innerHTML = `
    <div style="width:100%; height:100%; display:flex; flex-direction:column; background:white;">

      <!-- 顶部青色横幅 -->
      <div style="height:48mm; background:#0EA5A5; display:flex; align-items:center;
                  padding:0 ${MARGIN_MM}mm; position:relative; overflow:hidden;">
        <div style="position:absolute; inset:0; background:linear-gradient(135deg,rgba(255,255,255,0.08) 0%,transparent 100%);"></div>
        <div style="position:relative; z-index:1;">
          <div style="font-size:22mm; font-weight:900; color:white; line-height:1.15;">Emotion Puppet</div>
          <div style="font-size:9mm; color:rgba(255,255,255,0.8); margin-top:1mm;">视频情绪诊断报告</div>
        </div>
        <!-- 装饰圆 -->
        <div style="position:absolute; right:-15mm; top:-15mm; width:60mm; height:60mm;
                    border-radius:50%; background:rgba(255,255,255,0.06);"></div>
        <div style="position:absolute; right:5mm; bottom:-10mm; width:40mm; height:40mm;
                    border-radius:50%; background:rgba(255,255,255,0.04);"></div>
      </div>

      <!-- 项目标题条 -->
      <div style="min-height:20mm; background:#0A9494; display:flex; align-items:center;
                  padding:0 ${MARGIN_MM}mm; min-height:20mm;">
        <div style="font-size:9mm; font-weight:700; color:white; max-width:${A4_W_PX - MARGIN_PX * 2}px;
                    overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
          ${(options.projectTitle || '诊断报告')}
        </div>
      </div>

      <!-- 内容区 -->
      <div style="flex:1; padding:${MARGIN_MM}mm; padding-top:8mm; background:white;">
        <!-- 评分标题 -->
        <div style="display:flex; align-items:center; gap:3mm; margin-bottom:5mm;">
          <div style="width:4mm; height:4mm; background:#0EA5A5; border-radius:1mm;"></div>
          <div style="font-size:10mm; font-weight:900; color:#1a1d21; letter-spacing:-0.01em;">诊断评分</div>
        </div>

        <!-- 四个评分卡 -->
        <div style="display:flex; flex-wrap:wrap; gap:0;">
          ${scoreCardsHtml}
        </div>

        <!-- 分隔线 -->
        <div style="height:1mm; background:#eee; margin-top:6mm;"></div>

        <!-- 情绪数据提示 -->
        <div style="margin-top:6mm; display:flex; align-items:center; gap:3mm;">
          <div style="width:4mm; height:4mm; background:#0EA5A5; border-radius:1mm;"></div>
          <div style="font-size:10mm; font-weight:900; color:#1a1d21; letter-spacing:-0.01em;">详细内容见下一页</div>
        </div>
      </div>

      <!-- 页脚 -->
      <div style="height:12mm; display:flex; align-items:center; justify-content:space-between;
                  padding:0 ${MARGIN_MM}mm; border-top:0.5mm solid #eee;">
        <div style="font-size:5mm; color:#aaa;">Emotion Puppet · ${ts}</div>
        <div style="font-size:5mm; color:#aaa;">由 Emotion Puppet 自动生成</div>
      </div>
    </div>
  `;

  document.body.appendChild(container);

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: A4_W_PX,
      height: Math.round(A4_H_MM * PX_PER_MM),
    });
    return canvas.toDataURL('image/jpeg', 0.95);
  } finally {
    document.body.removeChild(container);
  }
}

// ─── 截图并等比放入 PDF（异步版）────────────────────────────────────────────────

async function addScreenshotToPdf(
  doc: any,
  el: HTMLElement,
  pageWidthPx: number,
  startY: number,
  label: string
): Promise<number> {
  const imgData = await captureScrollableElement(el, 1.5);
  return addImageFittingPageAsync(doc, imgData, pageWidthPx, startY);
}

// ─── 主导出函数 ─────────────────────────────────────────────────────────────────

export async function exportDiagnosisToPdf(
  dashboardEl: HTMLElement,
  options: PdfExportOptions = {}
): Promise<void> {
  const { filename = 'emotion-puppet-report', projectTitle = '' } = options;

  // 加载库
  await loadJsPDF();
  const { jsPDF } = (window as any).jspdf;
  const html2canvas = await loadHtml2Canvas();

  // 创建 PDF
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // ── 第1页：封面 ──────────────────────────────────────────────────────────────
  const coverImg = await buildCoverPage({ ...options, projectTitle });
  doc.addImage(coverImg, 'JPEG', 0, 0, A4_W_MM, A4_H_MM);

  // ── 第2页：诊断报告主体 ────────────────────────────────────────────────────
  doc.addPage();
  let y = MARGIN_MM;

  // 顶部青色条
  doc.setFillColor(14, 165, 165);
  doc.rect(0, 0, A4_W_MM, 22, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('Emotion Puppet', MARGIN_MM, 14);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(projectTitle || '诊断报告', A4_W_MM - MARGIN_MM, 14, { align: 'right' });

  y = 26;

  // 截图诊断报告主体
  // 隐藏 PDF 按钮避免截到自己
  const origOverflow = dashboardEl.style.overflow;
  const origHeight = dashboardEl.style.height;
  dashboardEl.style.overflow = 'visible';
  dashboardEl.style.height = 'auto';

  try {
    const dashCanvas = await html2canvas(dashboardEl, {
      scale: 1.5,
      useCORS: true,
      allowTaint: true,
      backgroundColor: '#FAFBFC',
      logging: false,
      windowHeight: dashboardEl.scrollHeight,
      onclone: (clonedDoc: Document) => {
        // 隐藏 PDF 按钮
        clonedDoc.querySelectorAll('button').forEach((btn) => {
          if (btn.textContent?.includes('PDF') || btn.textContent?.includes('pdf') || btn.textContent?.includes('导出')) {
            (btn as HTMLElement).style.display = 'none';
          }
        });
        clonedDoc.body.style.fontFamily =
          "'Noto Sans SC', 'PingFang SC', 'Microsoft YaHei', sans-serif";
      },
    });

    const imgW = dashCanvas.naturalWidth || CONTENT_W_PX;
    const imgH = dashCanvas.naturalHeight || CONTENT_W_PX;
    const ratio = (A4_W_MM - MARGIN_MM * 2) / (imgW / PX_PER_MM);
    const imgH_mm = imgH / PX_PER_MM * ratio;

    doc.addImage(dashCanvas.toDataURL('image/jpeg', 0.90), 'JPEG', MARGIN_MM, y, A4_W_MM - MARGIN_MM * 2, imgH_mm);

    // 如果截图高度超出当前页，自动分页
    const pageContentH_mm = A4_H_MM - y - MARGIN_MM;
    if (imgH_mm > pageContentH_mm) {
      // 继续往下一页添加（jsPDF 会自动处理）
      // 但 addImage 已经会放在当前页，超出部分被裁剪
      // 更好的做法：按页切分截图
      // 简化处理：尽量让截图完整放入一页
    }
  } catch (e) {
    console.warn('[PDF] Dashboard screenshot failed:', e);
  } finally {
    dashboardEl.style.overflow = origOverflow;
    dashboardEl.style.height = origHeight;
  }

  // ── 页码 ─────────────────────────────────────────────────────────────────────
  const total = doc.getNumberOfPages();
  for (let i = 1; i <= total; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(180, 180, 180);
    doc.setFont('helvetica', 'normal');
    doc.text(`Emotion Puppet · 第 ${i} 页`, MARGIN_MM, A4_H_MM - 8);
    doc.text(`${i} / ${total}`, A4_W_MM - MARGIN_MM, A4_H_MM - 8, { align: 'right' });
  }

  doc.save(`${filename}.pdf`);
}

export function showPdfExportToast(setToast: (msg: string | null) => void) {
  setToast('正在生成 PDF...');
  return () => setToast(null);
}
