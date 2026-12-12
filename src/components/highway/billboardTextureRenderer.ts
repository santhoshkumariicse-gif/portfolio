import * as THREE from 'three';
import { HighwayMilestoneData } from './HighwayMilestones';

export type BillboardTextureTier = '4k' | '2.5k' | '1080p' | 'preview';

export interface BillboardRenderResolution {
  tier: BillboardTextureTier;
  width: number;
  height: number;
}

export const LOGICAL_CANVAS_WIDTH = 3840;
export const LOGICAL_CANVAS_HEIGHT = 2160;

export function getAdaptiveResolution(
  viewportWidth: number,
  isInActiveWindow: boolean
): BillboardRenderResolution {
  // Distant billboards hold lightweight previews (~0.9 MiB) until approached
  if (!isInActiveWindow) {
    return { tier: 'preview', width: 640, height: 360 };
  }

  const deviceMem =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? Number((navigator as any).deviceMemory || 4)
      : 4;

  // Guard low-memory devices from simultaneous 31.6 MiB 4K textures
  if (deviceMem <= 2 || viewportWidth < 768) {
    return { tier: '1080p', width: 1920, height: 1080 };
  }

  if (viewportWidth >= 1440) {
    return { tier: '4k', width: 3840, height: 2160 };
  }

  return { tier: '2.5k', width: 2560, height: 1440 };
}

const imageCache = new Map<string, Promise<HTMLImageElement | null>>();

const loadCachedImage = (src: string): Promise<HTMLImageElement | null> => {
  if (imageCache.has(src)) {
    return imageCache.get(src)!;
  }
  const promise = new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
};

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  fill: string,
  stroke?: string,
  lineWidth = 2
) => {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
};

const drawTrackedText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  letterSpacingPx: number
) => {
  if (letterSpacingPx === 0) {
    ctx.fillText(text, x, y);
    return;
  }
  let cursorX = x;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + letterSpacingPx;
  }
};

const drawWrappedText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 16
): number => {
  const words = text.split(/\s+/);
  let line = '';
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      lineCount++;
      if (lineCount >= maxLines) return currentY + lineHeight;
      line = word;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line && lineCount < maxLines) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
};

const drawImagePreserveAspect = (
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  radius = 20
) => {
  const srcRatio = img.naturalWidth / Math.max(img.naturalHeight, 1);
  const dstRatio = dw / Math.max(dh, 1);

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (srcRatio > dstRatio) {
    sw = img.naturalHeight * dstRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / dstRatio;
    sy = (img.naturalHeight - sh) * 0.25; // Favor upper portrait framing
  }

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(dx, dy, dw, dh, radius);
  ctx.clip();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  ctx.restore();
};

const drawSkillPills = (
  ctx: CanvasRenderingContext2D,
  skills: string[],
  startX: number,
  startY: number,
  maxWidth: number,
  isDark = false
) => {
  let cx = startX;
  let cy = startY;
  const pillH = 68;
  const gapX = 20;
  const gapY = 22;

  ctx.font = '700 36px Inter, sans-serif';
  for (const label of skills) {
    const textW = ctx.measureText(label).width;
    const pillW = Math.ceil(textW + 56);
    if (cx + pillW > startX + maxWidth && cx > startX) {
      cx = startX;
      cy += pillH + gapY;
    }
    drawRoundedRect(
      ctx,
      cx,
      cy,
      pillW,
      pillH,
      14,
      isDark ? '#1A2029' : '#FFFFFF',
      isDark ? 'rgba(255,255,255,0.14)' : 'rgba(9,11,14,0.14)',
      2
    );
    ctx.fillStyle = '#C62836';
    ctx.beginPath();
    ctx.arc(cx + 26, cy + pillH / 2, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isDark ? '#F2F4F7' : '#090B0E';
    ctx.fillText(label, cx + 44, cy + 46);
    cx += pillW + gapX;
  }
};

const drawProjectSchematic = (
  ctx: CanvasRenderingContext2D,
  kind: 'lorrybook' | 'nexusats' | 'recallai',
  x: number,
  y: number,
  w: number,
  h: number
) => {
  drawRoundedRect(ctx, x, y, w, h, 20, '#090B0E', 'rgba(198,40,54,0.45)', 2);

  // Precision subtle engineering grid inside schematic viewport
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 20);
  ctx.clip();
  ctx.strokeStyle = 'rgba(220,226,232,0.06)';
  ctx.lineWidth = 2;
  for (let gx = x + 60; gx < x + w; gx += 60) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
  for (let gy = y + 60; gy < y + h; gy += 60) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }

  if (kind === 'lorrybook') {
    // Route nodes & geofenced dispatch path
    const pts = [
      [x + 120, y + h * 0.65],
      [x + w * 0.38, y + h * 0.35],
      [x + w * 0.68, y + h * 0.6],
      [x + w - 120, y + h * 0.3]
    ];
    ctx.strokeStyle = '#C62836';
    ctx.lineWidth = 6;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();

    const labels = ['GATE IN', 'QUEUE', 'DISPATCH', 'TRIP LOG'];
    pts.forEach(([px, py], i) => {
      ctx.fillStyle = i === 2 ? '#E85D68' : '#F2F4F7';
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#C62836';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#C9D0D8';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillText(labels[i], px - 46, py + 44);
    });
  } else if (kind === 'nexusats') {
    // 3-stage ATS pipeline: PDF PARSE -> BLIND FILTER -> SCORECARD
    const stages = ['RESUME PARSE', 'BLIND FILTER', 'SCORECARD'];
    const boxW = 270;
    const boxH = 100;
    const startX = x + 65;
    stages.forEach((lbl, idx) => {
      const bx = startX + idx * 320;
      const by = y + h * 0.5 - boxH / 2;
      drawRoundedRect(ctx, bx, by, boxW, boxH, 12, '#171B20', idx === 1 ? '#E85D68' : '#626C78', 3);
      ctx.fillStyle = idx === 1 ? '#E85D68' : '#F2F4F7';
      ctx.font = '800 24px "JetBrains Mono", monospace';
      ctx.fillText(lbl, bx + 28, by + 58);
      if (idx < 2) {
        ctx.strokeStyle = '#C62836';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(bx + boxW + 6, y + h * 0.5);
        ctx.lineTo(bx + boxW + 44, y + h * 0.5);
        ctx.stroke();
      }
    });
  } else {
    // Multi-agent vector RAG graph
    const center = [x + w * 0.5, y + h * 0.5];
    const nodes = [
      [x + 150, y + 75, 'CHUNKS'],
      [x + w - 160, y + 75, 'VECTORS'],
      [x + 150, y + h - 65, 'REACT LOOP'],
      [x + w - 160, y + h - 65, 'CITATIONS']
    ] as const;
    ctx.strokeStyle = 'rgba(198,40,54,0.85)';
    ctx.lineWidth = 4;
    nodes.forEach(([nx, ny]) => {
      ctx.beginPath();
      ctx.moveTo(center[0], center[1]);
      ctx.lineTo(nx, ny);
      ctx.stroke();
    });
    drawRoundedRect(ctx, center[0] - 115, center[1] - 38, 230, 76, 38, '#C62836');
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 26px "JetBrains Mono", monospace';
    ctx.fillText('RAG CORE', center[0] - 68, center[1] + 9);

    nodes.forEach(([nx, ny, lbl]) => {
      drawRoundedRect(ctx, nx - 105, ny - 28, 210, 56, 12, '#171B20', '#87919D', 2);
      ctx.fillStyle = '#F2F4F7';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText(lbl, nx - 72, ny + 8);
    });
  }

  ctx.restore();
};

export async function createAdaptiveBillboardTexture(
  data: HighwayMilestoneData,
  resolution: BillboardRenderResolution,
  maxAnisotropy: number
): Promise<THREE.Texture | null> {
  const drawStart = typeof performance !== 'undefined' ? performance.now() : 0;
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = resolution.width;
  canvas.height = resolution.height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return null;

  ctx.save();
  // Scale uniformly from canonical 3840x2160 UHD engineering grid
  ctx.scale(resolution.width / LOGICAL_CANVAS_WIDTH, resolution.height / LOGICAL_CANVAS_HEIGHT);

  const isDark = data.category === 'profile' || data.category === 'cybersecurity';
  const bgColor = isDark ? '#090B0E' : '#F2F4F7';
  const surfaceColor = isDark ? '#12161D' : '#E6EBF1';
  const borderColor = isDark ? 'rgba(242,244,247,0.12)' : 'rgba(9,11,14,0.12)';
  const textPrimary = isDark ? '#F2F4F7' : '#090B0E';
  const textSecondary = isDark ? '#DCE2E8' : '#171B20';
  const textMuted = isDark ? '#9BA5B2' : '#58626E';

  // 1. Canvas Surface & Outer Architectural Frame
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, LOGICAL_CANVAS_WIDTH, LOGICAL_CANVAS_HEIGHT);

  ctx.strokeStyle = isDark ? '#1F252E' : '#CFD6DF';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, LOGICAL_CANVAS_WIDTH - 12, LOGICAL_CANVAS_HEIGHT - 12);

  // Signature Left Racing Red Pillar
  ctx.fillStyle = '#C62836';
  ctx.fillRect(0, 0, 44, LOGICAL_CANVAS_HEIGHT);

  // 2. Top Precision Telemetry Strip (Y: 64..204)
  ctx.fillStyle = textMuted;
  ctx.font = '700 44px "JetBrains Mono", monospace';
  drawTrackedText(ctx, `${data.codeName.replace('SAN-', 'ACT-')}  //  KM ${data.km.toFixed(1)}`, 140, 146, 2);

  // Right Stat Badge Pill (dynamically measured)
  const badgeText = `${data.statBadge.label}: ${data.statBadge.value}`;
  ctx.font = '800 42px "JetBrains Mono", monospace';
  const badgeW = Math.max(520, Math.ceil(ctx.measureText(badgeText).width + 136));
  const badgeX = 3700 - badgeW;
  drawRoundedRect(ctx, badgeX, 88, badgeW, 84, 18, isDark ? '#171C24' : '#DCE2E8', '#C62836', 3);
  ctx.fillStyle = '#C62836';
  ctx.beginPath();
  ctx.arc(badgeX + 46, 130, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = textPrimary;
  ctx.fillText(badgeText, badgeX + 80, 145);

  // Subtle Header Divider
  ctx.fillStyle = borderColor;
  ctx.fillRect(140, 208, 3560, 3);

  const baseUrl = import.meta.env.BASE_URL || '/';
  const profileImage =
    data.category === 'profile'
      ? await loadCachedImage(`${baseUrl}assets/profile/santhosh-profile-formal.jpg`)
      : null;

  // ── 01. ABOUT ME (KM 1.0) ────────────────────────────────────────
  if (data.category === 'profile') {
    const px = 140;
    const py = 276;
    const pw = 1080;
    const ph = 1448; // Exact 0.746 ratio matching 970x1300 formal portrait

    drawRoundedRect(ctx, px, py, pw, ph, 28, '#12161D', 'rgba(255,255,255,0.14)', 4);
    if (profileImage) {
      drawImagePreserveAspect(ctx, profileImage, px + 14, py + 14, pw - 28, ph - 28, 20);
      // 1px inset pure white hair-border following rounded corner contour
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(px + 15, py + 15, pw - 30, ph - 30, 19);
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Minimal Corner Telemetry Reticles
    ctx.fillStyle = '#C62836';
    ctx.fillRect(px, py, 64, 8);
    ctx.fillRect(px, py, 8, 64);
    ctx.fillRect(px + pw - 64, py + ph - 8, 64, 8);
    ctx.fillRect(px + pw - 8, py + ph - 64, 8, 64);

    // Right Editorial Dossier Column
    const rx = 1340;
    const rw = 2360;

    ctx.fillStyle = '#F2F4F7';
    ctx.font = '900 156px Inter, sans-serif';
    drawTrackedText(ctx, 'SANTHOSH KUMAR M', rx, 410, -2);

    ctx.fillStyle = '#C62836';
    ctx.fillRect(rx, 452, 820, 10);

    ctx.fillStyle = '#E85D68';
    ctx.font = '800 50px "JetBrains Mono", monospace';
    ctx.fillText('CYBERSECURITY ENTHUSIAST  ·  COMPUTER SCIENCE ENGINEER', rx, 536);

    ctx.fillStyle = '#DCE2E8';
    ctx.font = '500 52px Inter, sans-serif';
    drawWrappedText(
      ctx,
      'Cybersecurity-focused Computer Science Engineering undergraduate specializing in web application security, vulnerability assessment, ethical hacking concepts, and Python automation.',
      rx,
      646,
      rw,
      78,
      4
    );

    const dossierCards = [
      {
        label: 'DEGREE & INSTITUTION',
        val: 'B.E. Computer Science & Engineering — Gnanamani College of Technology, Namakkal'
      },
      {
        label: 'ACADEMIC STANDING',
        val: 'Expected Graduation: May 2027  ·  Verified Cumulative GPA: 7.2 / 10.0'
      },
      {
        label: 'CORE TECHNICAL FOCUS',
        val: 'OWASP Top 10, Vulnerability Assessment Labs, Web Security & Python Tooling'
      },
      {
        label: 'OBJECTIVE & BASE',
        val: 'Namakkal, India  ·  Seeking Entry-Level Cybersecurity, SOC Analyst or Dev Roles'
      }
    ];

    dossierCards.forEach((card, idx) => {
      const cy = 1004 + idx * 194;
      drawRoundedRect(ctx, rx, cy, rw, 166, 20, surfaceColor, borderColor, 2);
      ctx.fillStyle = '#C62836';
      ctx.fillRect(rx, cy, 12, 166);

      ctx.fillStyle = '#E85D68';
      ctx.font = '800 38px "JetBrains Mono", monospace';
      ctx.fillText(card.label, rx + 46, cy + 62);

      ctx.fillStyle = '#F2F4F7';
      ctx.font = '600 46px Inter, sans-serif';
      ctx.fillText(card.val, rx + 46, cy + 124);
    });
  }

  // ── 02. EDUCATION (KM 2.0) ───────────────────────────────────────
  else if (data.category === 'education') {
    ctx.fillStyle = textPrimary;
    ctx.font = '900 140px Inter, sans-serif';
    drawTrackedText(ctx, 'ACADEMIC FOUNDATIONS', 140, 368, -2);

    ctx.fillStyle = textMuted;
    ctx.font = '700 48px "JetBrains Mono", monospace';
    ctx.fillText('Gnanamani College of Technology, Namakkal  ·  Expected May 2027  ·  GPA: 7.2 / 10.0', 140, 444);

    // Left Column: Degree & Standing
    const lx = 140;
    const ly = 516;
    const lw = 1580;
    const lh = 1316;
    drawRoundedRect(ctx, lx, ly, lw, lh, 28, surfaceColor, borderColor, 2);
    ctx.fillStyle = '#C62836';
    ctx.fillRect(lx, ly, 14, lh);

    ctx.fillStyle = textPrimary;
    ctx.font = '800 66px Inter, sans-serif';
    ctx.fillText('DEGREE & INSTITUTION', lx + 64, ly + 110);

    drawRoundedRect(ctx, lx + 64, ly + 158, 760, 74, 14, '#FFFFFF', '#C62836', 2);
    ctx.fillStyle = '#C62836';
    ctx.font = '800 40px "JetBrains Mono", monospace';
    ctx.fillText('BACHELOR OF ENGINEERING (B.E.)', lx + 92, ly + 209);

    ctx.fillStyle = textPrimary;
    ctx.font = '800 60px Inter, sans-serif';
    drawWrappedText(ctx, 'Computer Science and Engineering', lx + 64, ly + 318, lw - 128, 78, 2);

    ctx.fillStyle = textSecondary;
    ctx.font = '500 50px Inter, sans-serif';
    drawWrappedText(
      ctx,
      'Institution: Gnanamani College of Technology, Namakkal, Tamil Nadu, India.',
      lx + 64,
      ly + 450,
      lw - 128,
      74,
      3
    );

    // Highlighted GPA Metric Card
    drawRoundedRect(ctx, lx + 64, ly + 660, lw - 128, 210, 20, '#FFFFFF', borderColor, 2);
    ctx.fillStyle = '#C62836';
    ctx.font = '800 38px "JetBrains Mono", monospace';
    ctx.fillText('VERIFIED ACADEMIC RECORD', lx + 104, ly + 724);
    ctx.fillStyle = '#090B0E';
    ctx.font = '900 72px Inter, sans-serif';
    ctx.fillText('GPA 7.2 / 10.0  ·  CLASS OF 2027', lx + 104, ly + 818);

    ctx.fillStyle = textMuted;
    ctx.font = '500 46px Inter, sans-serif';
    drawWrappedText(
      ctx,
      'Curriculum integrating data structures, systems programming, computer networks, and defensive application security.',
      lx + 64,
      ly + 964,
      lw - 128,
      70,
      4
    );

    // Right Column: Specialized Coursework
    const rx = 1800;
    const rw = 1900;
    drawRoundedRect(ctx, rx, ly, rw, lh, 28, surfaceColor, borderColor, 2);
    ctx.fillStyle = '#C62836';
    ctx.fillRect(rx, ly, 14, lh);

    ctx.fillStyle = textPrimary;
    ctx.font = '800 66px Inter, sans-serif';
    ctx.fillText('SPECIALIZED COURSEWORK', rx + 64, ly + 110);

    const courses = [
      {
        num: '01',
        title: 'Ethical Hacking & Penetration Testing',
        desc: 'Vulnerability identification, attack surface reconnaissance, manual testing methods, and defensive countermeasures across web applications.'
      },
      {
        num: '02',
        title: 'Computer Networks',
        desc: 'Protocol stack analysis (TCP/IP, UDP, DNS, HTTP/S), packet flow inspection, network security fundamentals, and perimeter defense.'
      },
      {
        num: '03',
        title: 'Operating Systems',
        desc: 'Process concurrency, virtual memory architecture, Linux CLI administration, shell scripting foundations, and Windows internals.'
      }
    ];

    courses.forEach((crs, idx) => {
      const cy = ly + 178 + idx * 360;
      drawRoundedRect(ctx, rx + 64, cy, rw - 128, 324, 22, '#FFFFFF', borderColor, 2);
      drawRoundedRect(ctx, rx + 96, cy + 36, 92, 64, 12, '#E10620');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 38px "JetBrains Mono", monospace';
      ctx.fillText(crs.num, rx + 118, cy + 81);

      ctx.fillStyle = '#090B0E';
      ctx.font = '800 50px Inter, sans-serif';
      ctx.fillText(crs.title, rx + 216, cy + 84);

      ctx.fillStyle = '#58626E';
      ctx.font = '500 44px Inter, sans-serif';
      drawWrappedText(ctx, crs.desc, rx + 96, cy + 162, rw - 208, 66, 3);
    });
  }

  // ── 03. SKILLS JUNCTION (KM 3.0) ─────────────────────────────────
  else if (data.category === 'skills') {
    ctx.fillStyle = textPrimary;
    ctx.font = '900 140px Inter, sans-serif';
    drawTrackedText(ctx, 'TECHNICAL SKILLS JUNCTION', 140, 368, -2);

    ctx.fillStyle = textMuted;
    ctx.font = '700 48px "JetBrains Mono", monospace';
    ctx.fillText('Demonstrated Engineering & Security Competencies // 4 Core Domains', 140, 444);

    const quadrants = [
      {
        num: '01',
        title: 'PROGRAMMING LANGUAGES',
        subtitle: 'Automation scripting, OOP design & memory fundamentals',
        skills: ['Python', 'Java', 'C', 'Automation Scripts']
      },
      {
        num: '02',
        title: 'CYBERSECURITY SKILLS',
        subtitle: 'Lab-tested web vulnerability assessment & OWASP Top 10',
        skills: [
          'Web App Security',
          'Vulnerability Assessment',
          'CTF Challenges',
          'SQL Injection',
          'XSS',
          'Authentication Flaws'
        ]
      },
      {
        num: '03',
        title: 'OPERATING SYSTEMS',
        subtitle: 'System administration, terminal fluency & environment setup',
        skills: ['Linux (Basic)', 'Windows', 'Shell / CLI']
      },
      {
        num: '04',
        title: 'TOOLS & PLATFORMS',
        subtitle: 'Version control workflows & developer command line',
        skills: ['Git', 'Basic Command Line', 'GitHub Workflows']
      }
    ];

    quadrants.forEach((q, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const qx = 140 + col * 1810;
      const qy = 516 + row * 680;
      const qw = 1750;
      const qh = 636;

      drawRoundedRect(ctx, qx, qy, qw, qh, 26, surfaceColor, borderColor, 2);
      ctx.fillStyle = idx % 2 === 0 ? '#C62836' : '#090B0E';
      ctx.fillRect(qx, qy, 14, qh);

      drawRoundedRect(ctx, qx + 56, qy + 44, 88, 60, 12, '#C62836');
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 36px "JetBrains Mono", monospace';
      ctx.fillText(q.num, qx + 76, qy + 87);

      ctx.fillStyle = '#090B0E';
      ctx.font = '800 54px Inter, sans-serif';
      ctx.fillText(q.title, qx + 170, qy + 92);

      ctx.fillStyle = textMuted;
      ctx.font = '500 40px Inter, sans-serif';
      ctx.fillText(q.subtitle, qx + 56, qy + 162);

      ctx.fillStyle = borderColor;
      ctx.fillRect(qx + 56, qy + 200, qw - 112, 3);

      drawSkillPills(ctx, q.skills, qx + 56, qy + 244, qw - 112, false);
    });
  }

  // ── 04. FEATURED PROJECTS (KM 4.0) ───────────────────────────────
  else if (data.category === 'project') {
    ctx.fillStyle = textPrimary;
    ctx.font = '900 140px Inter, sans-serif';
    drawTrackedText(ctx, 'FEATURED ENGINEERING PROJECTS', 140, 368, -2);

    ctx.fillStyle = textMuted;
    ctx.font = '700 48px "JetBrains Mono", monospace';
    ctx.fillText('Production Systems & Prototype Architectures // 3 Verified Builds', 140, 444);

    const projects = [
      {
        kind: 'lorrybook' as const,
        num: '01',
        name: 'LORRYBOOK / RDA',
        badge: 'FLEET LOGISTICS PLATFORM',
        tech: 'React · Node.js · PostgreSQL · Tailwind',
        bullets: [
          'Real-time driver queue & route booking workflow',
          'Dispatch authorization & trip status REST APIs',
          'Geofenced check-in triggers for gate arrival logs',
          'Fast fleet history lookups & load validation'
        ]
      },
      {
        kind: 'nexusats' as const,
        num: '02',
        name: 'NEXUS ATS',
        badge: 'APPLICANT TRACKING ENGINE',
        tech: 'TypeScript · React · FastAPI · PostgreSQL',
        bullets: [
          'Automated PDF resume parser extracting skills',
          'Blind screening filter masking demographics',
          'Structured evaluation scorecards for teams',
          'Role-based candidate review pipelines'
        ]
      },
      {
        kind: 'recallai' as const,
        num: '03',
        name: 'RECALL AI',
        badge: 'MULTI-AGENT RAG PROTOTYPE',
        tech: 'Python · FastAPI · LangChain · Vector DB',
        bullets: [
          'Collegiate AI hackathon retrieval prototype',
          'Hierarchical document vector chunking store',
          'ReAct citation ground-truth validation loop',
          'Async FastAPI streaming LLM completions'
        ]
      }
    ];

    projects.forEach((p, idx) => {
      const px = 140 + idx * 1210;
      const py = 516;
      const pw = 1140;
      const ph = 1316;

      drawRoundedRect(ctx, px, py, pw, ph, 28, surfaceColor, borderColor, 2);
      ctx.fillStyle = idx === 1 ? '#9B1C28' : '#C62836';
      ctx.fillRect(px, py, pw, 14);

      // Architectural schematic illustration (crisp vector at 4K, domain-specific)
      drawProjectSchematic(ctx, p.kind, px + 44, py + 48, pw - 88, 290);

      // Title + Badge
      ctx.fillStyle = '#090B0E';
      ctx.font = '900 64px Inter, sans-serif';
      ctx.fillText(`${p.num}. ${p.name}`, px + 44, py + 430);

      drawRoundedRect(ctx, px + 44, py + 462, 640, 62, 12, '#FFFFFF', '#C62836', 2);
      ctx.fillStyle = '#C62836';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.fillText(p.badge, px + 70, py + 505);

      ctx.fillStyle = '#58626E';
      ctx.font = '700 36px "JetBrains Mono", monospace';
      drawWrappedText(ctx, p.tech, px + 44, py + 590, pw - 88, 48, 2);

      ctx.fillStyle = borderColor;
      ctx.fillRect(px + 44, py + 668, pw - 88, 3);

      p.bullets.forEach((b, bIdx) => {
        const by = py + 742 + bIdx * 140;
        ctx.fillStyle = '#C62836';
        ctx.beginPath();
        ctx.arc(px + 62, by - 14, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#171B20';
        ctx.font = '500 44px Inter, sans-serif';
        drawWrappedText(ctx, b, px + 96, by, pw - 140, 60, 2);
      });
    });
  }

  // ── 05. INTERNSHIP EXPERIENCE (KM 5.0) ───────────────────────────
  else if (data.category === 'experience') {
    ctx.fillStyle = textPrimary;
    ctx.font = '900 140px Inter, sans-serif';
    drawTrackedText(ctx, 'PROFESSIONAL INTERNSHIPS', 140, 368, -2);

    ctx.fillStyle = textMuted;
    ctx.font = '700 48px "JetBrains Mono", monospace';
    ctx.fillText('Verified Industry Software Engineering Experience // Cybernaut & ELITA', 140, 444);

    const internships = [
      {
        num: '01',
        company: 'CYBERNAUT',
        role: 'Python Developer Intern',
        period: 'July 2024 – Present',
        location: 'Karur, Tamil Nadu, India',
        bullets: [
          'Developed and maintained Python scripts with a focus on clean, efficient, and readable code.',
          'Debugged applications and systematically resolved logical and runtime errors.',
          'Applied maintainable code structure relevant to security tooling and task automation.',
          'Practiced defensive error handling and modular software conventions.'
        ]
      },
      {
        num: '02',
        company: 'ELITA',
        role: 'Web and App Development Intern',
        period: 'July 2025 – August 2025',
        location: 'Bangalore, Karnataka, India',
        bullets: [
          'Created reusable UI components, reducing development time for new pages by ~25%.',
          'Learned client-server request lifecycles and scalable web application structures.',
          'Gained practical awareness of common web security flaws through active feature work.',
          'Collaborated on responsive frontend components and application state flows.'
        ]
      }
    ];

    internships.forEach((exp, idx) => {
      const ex = 140 + idx * 1810;
      const ey = 516;
      const ew = 1750;
      const eh = 1316;

      drawRoundedRect(ctx, ex, ey, ew, eh, 28, surfaceColor, borderColor, 2);
      ctx.fillStyle = idx === 0 ? '#C62836' : '#9B1C28';
      ctx.fillRect(ex, ey, 14, eh);

      drawRoundedRect(ctx, ex + 64, ey + 52, 88, 60, 12, '#090B0E');
      ctx.fillStyle = '#F2F4F7';
      ctx.font = '800 36px "JetBrains Mono", monospace';
      ctx.fillText(exp.num, ex + 84, ey + 95);

      ctx.fillStyle = '#090B0E';
      ctx.font = '900 84px Inter, sans-serif';
      ctx.fillText(exp.company, ex + 180, ey + 108);

      ctx.fillStyle = '#C62836';
      ctx.font = '800 50px "JetBrains Mono", monospace';
      ctx.fillText(exp.role, ex + 64, ey + 196);

      drawRoundedRect(ctx, ex + 64, ey + 232, ew - 128, 76, 14, '#FFFFFF', borderColor, 2);
      ctx.fillStyle = '#58626E';
      ctx.font = '700 38px "JetBrains Mono", monospace';
      ctx.fillText(`${exp.period}   ·   ${exp.location}`, ex + 96, ey + 284);

      exp.bullets.forEach((b, bIdx) => {
        const by = ey + 404 + bIdx * 212;
        ctx.fillStyle = '#C62836';
        ctx.beginPath();
        ctx.arc(ex + 82, by - 14, 10, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#171B20';
        ctx.font = '500 48px Inter, sans-serif';
        drawWrappedText(ctx, b, ex + 124, by, ew - 196, 68, 3);
      });
    });
  }

  // ── 06. CYBERSECURITY LAB & INVOLVEMENT (KM 6.0) ─────────────────
  else if (data.category === 'cybersecurity') {
    ctx.fillStyle = textPrimary;
    ctx.font = '900 132px Inter, sans-serif';
    drawTrackedText(ctx, 'CYBERSECURITY LAB & INVOLVEMENT', 140, 368, -2);

    ctx.fillStyle = '#E85D68';
    ctx.font = '700 46px "JetBrains Mono", monospace';
    ctx.fillText('Hands-on Vulnerability Assessment, CTF Challenges & Campus Leadership', 140, 444);

    // Left Panel
    const lx = 140;
    const ly = 516;
    const cw = 1750;
    const ch = 1120;

    drawRoundedRect(ctx, lx, ly, cw, ch, 28, surfaceColor, borderColor, 2);
    ctx.fillStyle = '#C62836';
    ctx.fillRect(lx, ly, 14, ch);

    ctx.fillStyle = '#F2F4F7';
    ctx.font = '800 64px Inter, sans-serif';
    ctx.fillText('PRACTICAL LAB EXPOSURE', lx + 64, ly + 108);

    const labPoints = [
      'Practiced web application security testing using intentionally vulnerable lab applications.',
      'Explored OWASP Top 10 classes including SQL Injection (SQLi), Cross-Site Scripting (XSS), and authentication flaws.',
      'Built custom Python scripts for task automation, reconnaissance, and security lab experimentation.',
      'Studied secure development practices to identify and remediate vulnerabilities prior to deployment.'
    ];

    labPoints.forEach((b, idx) => {
      const by = ly + 220 + idx * 212;
      ctx.fillStyle = '#C62836';
      ctx.beginPath();
      ctx.arc(lx + 82, by - 14, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#DCE2E8';
      ctx.font = '500 46px Inter, sans-serif';
      drawWrappedText(ctx, b, lx + 124, by, cw - 196, 66, 3);
    });

    // Right Panel
    const rx = 1950;
    drawRoundedRect(ctx, rx, ly, cw, ch, 28, surfaceColor, borderColor, 2);
    ctx.fillStyle = '#C62836';
    ctx.fillRect(rx, ly, 14, ch);

    ctx.fillStyle = '#F2F4F7';
    ctx.font = '800 64px Inter, sans-serif';
    ctx.fillText('CAMPUS CLUB & CTF CHALLENGES', rx + 64, ly + 108);

    const clubPoints = [
      'Cybersecurity Club Member — Gnanamani College of Technology, Namakkal (August 2022 – May 2024).',
      'Participated in Capture The Flag (CTF) competitions focused on web security and basic exploitation.',
      'Gained hands-on exposure to vulnerability identification, enumeration, and defensive mitigation.',
      'Actively researched ethical hacking methodology and secure system configuration.'
    ];

    clubPoints.forEach((b, idx) => {
      const by = ly + 220 + idx * 212;
      ctx.fillStyle = '#E85D68';
      ctx.beginPath();
      ctx.arc(rx + 82, by - 14, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#DCE2E8';
      ctx.font = '500 46px Inter, sans-serif';
      drawWrappedText(ctx, b, rx + 124, by, cw - 196, 66, 3);
    });

    // Bottom Full-Width Interests & Languages Strip
    drawRoundedRect(ctx, 140, 1684, 3560, 148, 22, surfaceColor, borderColor, 2);
    ctx.fillStyle = '#C62836';
    ctx.fillRect(140, 1684, 14, 148);
    ctx.fillStyle = '#FF3548';
    ctx.font = '800 40px "JetBrains Mono", monospace';
    ctx.fillText('INTERESTS & LANGUAGES:', 200, 1772);
    ctx.fillStyle = '#F2F4F7';
    ctx.font = '600 46px Inter, sans-serif';
    ctx.fillText('Cybersecurity Research  ·  Security Tooling   |   Languages: English (Professional), Tamil (Native)', 850, 1774);
  }

  // ── 07. CONTACT & DISPATCH (KM 7.0) ──────────────────────────────
  else if (data.category === 'destination') {
    ctx.fillStyle = textPrimary;
    ctx.font = '900 132px Inter, sans-serif';
    drawTrackedText(ctx, 'DIRECT CONTACT & DISPATCH TERMINAL', 140, 368, -2);

    ctx.fillStyle = '#C62836';
    ctx.font = '700 46px "JetBrains Mono", monospace';
    ctx.fillText('Seeking Entry-Level Cybersecurity, SOC Analyst & Software Development Roles', 140, 444);

    const drawChannelPanel = (
      x: number,
      title: string,
      accent: string,
      rows: { label: string; val: string }[]
    ) => {
      const w = 1750;
      const y = 516;
      const h = 1316;
      drawRoundedRect(ctx, x, y, w, h, 28, surfaceColor, borderColor, 2);
      ctx.fillStyle = accent;
      ctx.fillRect(x, y, 14, h);

      ctx.fillStyle = '#090B0E';
      ctx.font = '800 62px Inter, sans-serif';
      ctx.fillText(title, x + 64, y + 108);

      rows.forEach((row, idx) => {
        const ry = y + 178 + idx * 276;
        drawRoundedRect(ctx, x + 64, ry, w - 128, 224, 20, '#FFFFFF', borderColor, 2);
        ctx.fillStyle = accent;
        ctx.font = '800 36px "JetBrains Mono", monospace';
        ctx.fillText(row.label, x + 104, ry + 76);

        ctx.fillStyle = '#090B0E';
        ctx.font = '700 50px Inter, sans-serif';
        ctx.fillText(row.val, x + 104, ry + 158);
      });
    };

    drawChannelPanel(140, 'DIRECT COMMUNICATION CHANNELS', '#C62836', [
      { label: 'EMAIL ADDRESS', val: 'santhoshkumar160706@gmail.com' },
      { label: 'DIRECT PHONE', val: '+91 9345402493' },
      { label: 'LOCATION', val: 'Namakkal, Tamil Nadu, India' },
      { label: 'AVAILABILITY', val: 'Internships / Entry-Level Cybersecurity & Dev Roles' }
    ]);

    drawChannelPanel(1950, 'VERIFIED DIGITAL PROFILES', '#C62836', [
      { label: 'LINKEDIN PROFILE', val: 'linkedin.com/in/santhosh-kumar-8681612a4' },
      { label: 'GITHUB REPOSITORY', val: 'github.com/santhoshkumariicse-gif' },
      { label: 'LIVE PORTFOLIO URL', val: 'santhoshkumariicse-gif.github.io/portfolio/' },
      { label: 'ACADEMIC CREDENTIAL', val: 'Gnanamani College of Technology · B.E. CSE (7.2)' }
    ]);
  }

  // 3. Bottom Engineering Telemetry Bar (Y: 1960..2160)
  ctx.fillStyle = '#14181F';
  ctx.fillRect(0, 1960, LOGICAL_CANVAS_WIDTH, 200);

  ctx.fillStyle = '#C62836';
  ctx.fillRect(0, 1960, LOGICAL_CANVAS_WIDTH, 5);

  ctx.fillStyle = '#F2F4F7';
  ctx.font = '800 44px "JetBrains Mono", monospace';
  drawTrackedText(
    ctx,
    `THE ROAD OF SANTHOSH  ·  SECTION ${data.id.replace('km-', '').padStart(2, '0').toUpperCase()}  ·  UHD DASHBOARD`,
    140,
    2078,
    1.5
  );

  ctx.fillStyle = '#E85D68';
  ctx.font = '800 42px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`KM ${data.km.toFixed(1)} / 7.0  ·  ${resolution.width}×${resolution.height}  ·  VERIFIED`, 3700, 2078);
  ctx.textAlign = 'left';

  ctx.restore();

  // Convert 2D canvas into an async ImageBitmap when supported so WebGL upload avoids a
  // ~200-300ms synchronous Skia->D3D11 cross-context stall during 4K mipmap generation.
  let texture: THREE.Texture;
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(canvas, {
        imageOrientation: 'flipY',
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none'
      });
      // Release 2D Skia backing store immediately once bitmap is snapshotted
      canvas.width = 0;
      canvas.height = 0;
      texture = new THREE.Texture(bitmap);
    } catch {
      texture = new THREE.CanvasTexture(canvas);
    }
  } else {
    texture = new THREE.CanvasTexture(canvas);
  }

  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  texture.needsUpdate = true;

  if (typeof performance !== 'undefined' && typeof window !== 'undefined') {
    const perf = ((window as any).__BILLBOARD_PERF__ ||= {
      cacheHits: 0,
      cacheMisses: 0,
      lastDrawMs: 0,
      lastUploadMs: 0,
      totalUploadMs: 0
    });
    perf.lastDrawMs = Number((performance.now() - drawStart).toFixed(2));
  }

  return texture;
}

// ── Bounded LRU Texture Cache & Pre-Upload Manager ─────────────────
interface CachedBillboardEntry {
  key: string;
  id: string;
  tier: BillboardTextureTier;
  texture: THREE.Texture;
  refCount: number;
}

const billboardTextureCache = new Map<string, CachedBillboardEntry>();
const inflightTexturePromises = new Map<string, Promise<THREE.Texture | null>>();
const textureKeyLookup = new WeakMap<THREE.Texture, string>();

function disposeTextureResources(texture: THREE.Texture): void {
  const image = texture.image as { close?: () => void; width?: number; height?: number } | null;
  if (image && typeof image.close === 'function') {
    try {
      image.close();
    } catch {
      // Already closed
    }
  } else if (image && 'width' in image && typeof HTMLCanvasElement !== 'undefined' && image instanceof HTMLCanvasElement) {
    image.width = 0;
    image.height = 0;
  }
  texture.dispose();
}

export function getBillboardTextureCacheKey(id: string, resolution: BillboardRenderResolution): string {
  return `${id}:${resolution.tier}:${resolution.width}x${resolution.height}`;
}

export function hasCachedBillboardTexture(id: string, resolution: BillboardRenderResolution): boolean {
  return billboardTextureCache.has(getBillboardTextureCacheKey(id, resolution));
}

function getFullResCacheLimit(viewportWidth: number): number {
  const deviceMem =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? Number((navigator as any).deviceMemory || 4)
      : 4;
  if (deviceMem <= 2 || viewportWidth < 768) return 2;
  return 4;
}

function evictOverflowFullResTextures(viewportWidth: number, protectedKeys: Set<string>): void {
  const maxFullRes = getFullResCacheLimit(viewportWidth);
  const fullResEntries = Array.from(billboardTextureCache.values()).filter((e) => e.tier !== 'preview');
  let overflow = fullResEntries.length - maxFullRes;
  if (overflow <= 0) return;

  for (const entry of fullResEntries) {
    if (overflow <= 0) break;
    if (protectedKeys.has(entry.key) || entry.refCount > 0) continue;
    disposeTextureResources(entry.texture);
    billboardTextureCache.delete(entry.key);
    overflow--;
  }
}

export function retainBillboardTexture(texture: THREE.Texture | null): void {
  if (!texture) return;
  const key = textureKeyLookup.get(texture);
  if (!key) return;
  const entry = billboardTextureCache.get(key);
  if (entry) entry.refCount += 1;
}

export function releaseBillboardTexture(texture: THREE.Texture | null): void {
  if (!texture) return;
  const key = textureKeyLookup.get(texture);
  if (!key) return;
  const entry = billboardTextureCache.get(key);
  if (entry && entry.refCount > 0) {
    entry.refCount -= 1;
  }
}

export async function getOrCreateBillboardTexture(
  data: HighwayMilestoneData,
  resolution: BillboardRenderResolution,
  renderer: THREE.WebGLRenderer,
  viewportWidth: number,
  protectedKeys: Set<string>
): Promise<THREE.Texture | null> {
  const key = getBillboardTextureCacheKey(data.id, resolution);
  const perf =
    typeof window !== 'undefined'
      ? ((window as any).__BILLBOARD_PERF__ ||= {
          cacheHits: 0,
          cacheMisses: 0,
          lastDrawMs: 0,
          lastUploadMs: 0,
          totalUploadMs: 0
        })
      : null;

  const existing = billboardTextureCache.get(key);
  if (existing) {
    // Refresh LRU recency
    billboardTextureCache.delete(key);
    billboardTextureCache.set(key, existing);
    if (perf) perf.cacheHits += 1;
    return existing.texture;
  }

  const inflight = inflightTexturePromises.get(key);
  if (inflight) {
    return inflight;
  }

  if (perf) perf.cacheMisses += 1;

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const promise = createAdaptiveBillboardTexture(data, resolution, maxAnisotropy)
    .then(async (tex) => {
      if (!tex) {
        inflightTexturePromises.delete(key);
        return null;
      }

      // Separate CPU 2D paint from GPU texture upload/mipmap generation across a frame boundary
      if (typeof requestAnimationFrame === 'function') {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      }
      inflightTexturePromises.delete(key);

      // Eagerly pre-upload & build mipmaps while off the camera arrival critical path
      const uploadStart = typeof performance !== 'undefined' ? performance.now() : 0;
      try {
        renderer.initTexture(tex);
      } catch {
        // Safe fallback if context lost
      }
      if (perf && typeof performance !== 'undefined') {
        const elapsed = Number((performance.now() - uploadStart).toFixed(2));
        perf.lastUploadMs = elapsed;
        perf.totalUploadMs = Number((perf.totalUploadMs + elapsed).toFixed(2));
      }

      textureKeyLookup.set(tex, key);
      billboardTextureCache.set(key, {
        key,
        id: data.id,
        tier: resolution.tier,
        texture: tex,
        refCount: 0
      });
      evictOverflowFullResTextures(viewportWidth, protectedKeys);
      return tex;
    })
    .catch(() => {
      inflightTexturePromises.delete(key);
      return null;
    });

  inflightTexturePromises.set(key, promise);
  return promise;
}

export function disposeBillboardTextureCache(): void {
  for (const entry of billboardTextureCache.values()) {
    disposeTextureResources(entry.texture);
  }
  billboardTextureCache.clear();
  inflightTexturePromises.clear();
  if (typeof window !== 'undefined') {
    delete (window as any).__BILLBOARD_PERF__;
  }
}
