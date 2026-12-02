import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { DETAILED_HIGHWAY_MILESTONES, HighwayMilestoneData } from './HighwayMilestones';
import { HIGHWAY_SPLINE } from './HighwaySpline';
import { useHighwayState } from './HighwayStateContext';
import { SoundFX } from '../../utils/SoundFX';

interface SingleBillboardProps {
  data: HighwayMilestoneData;
  onSelect: (data: HighwayMilestoneData) => void;
}

const loadImage = (src: string): Promise<HTMLImageElement | null> =>
  new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });

const wrapText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number = 20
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
      if (lineCount >= maxLines) return currentY;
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

const drawCard = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  fill: string,
  stroke?: string,
  lineWidth: number = 1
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

const createBillboardTexture = async (data: HighwayMilestoneData): Promise<THREE.CanvasTexture | null> => {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1152;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isDark = data.category === 'profile' || data.category === 'cybersecurity';
  const bgColor = isDark ? '#090B0E' : '#F2F4F7';
  const textPrimary = isDark ? '#F2F4F7' : '#090B0E';
  const cardBg = isDark ? '#14181F' : '#E7ECF2';
  const cardBorder = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(9,11,14,0.12)';

  // 1. Solid Engineered Canvas Background
  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle Outer Border
  ctx.strokeStyle = isDark ? '#222933' : '#D0D7DE';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  // Left Vertical Signature Racing Red Accent Bar
  ctx.fillStyle = '#E10620';
  ctx.fillRect(0, 0, 28, canvas.height);

  // 2. Top Precision Telemetry Strip (Y: 28 to 110)
  ctx.fillStyle = textPrimary;
  ctx.font = '700 36px "JetBrains Mono", monospace';
  ctx.fillText(data.codeName.replace('SAN-', 'ACT-'), 80, 80);

  // Stat Badge Pill on Right (dynamically sized to prevent text overflow)
  const badgeText = `${data.statBadge.label}: ${data.statBadge.value}`;
  ctx.font = '800 28px "JetBrains Mono", monospace';
  const badgeTextWidth = ctx.measureText(badgeText).width;
  const pillW = Math.max(320, Math.ceil(badgeTextWidth + 76));
  const pillX = 1968 - pillW;
  drawCard(ctx, pillX, 44, pillW, 56, 12, isDark ? '#1B2028' : '#DCE2E8', '#E10620', 2);
  ctx.fillStyle = '#E10620';
  ctx.beginPath();
  ctx.arc(pillX + 26, 72, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = textPrimary;
  ctx.fillText(badgeText, pillX + 48, 81);

  // Divider Line
  ctx.fillStyle = isDark ? '#222933' : '#D0D7DE';
  ctx.fillRect(80, 115, 1888, 2);

  const baseUrl = import.meta.env.BASE_URL || '/';
  const profileImage = await loadImage(`${baseUrl}assets/profile/santhosh-profile-formal.jpg`);

  // ── CHAPTER 1: ABOUT SANTHOSH (KM 1.0) ───────────────────────────
  if (data.category === 'profile') {
    // Left: High-Res Profile Portrait
    if (profileImage) {
      drawCard(ctx, 80, 150, 620, 780, 16, '#000000', '#C9D0D8', 6);
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(83, 153, 614, 774, 12);
      ctx.clip();
      ctx.drawImage(profileImage, 83, 153, 614, 774);
      ctx.restore();

      // Corner Red Framing Accents
      ctx.fillStyle = '#E10620';
      ctx.fillRect(80, 150, 40, 6);
      ctx.fillRect(80, 150, 6, 40);
      ctx.fillRect(660, 150, 40, 6);
      ctx.fillRect(694, 150, 6, 40);
      ctx.fillRect(80, 924, 40, 6);
      ctx.fillRect(80, 890, 6, 40);
      ctx.fillRect(660, 924, 40, 6);
      ctx.fillRect(694, 890, 6, 40);
    }

    // Right: Structured Dossier
    ctx.fillStyle = '#F2F4F7';
    ctx.font = '900 86px Inter, sans-serif';
    ctx.fillText('SANTHOSH KUMAR M', 750, 245);

    // Accent Underline Bar
    ctx.fillStyle = '#E10620';
    ctx.fillRect(750, 268, 620, 8);

    ctx.fillStyle = '#FF3548';
    ctx.font = '800 36px "JetBrains Mono", monospace';
    ctx.fillText('CYBERSECURITY ENTHUSIAST & SOFTWARE DEVELOPER', 750, 330);

    // Bio Text
    ctx.fillStyle = '#DCE2E8';
    ctx.font = '500 32px Inter, sans-serif';
    wrapText(
      ctx,
      'Cybersecurity-focused Computer Science Engineering student interested in web application security, vulnerability assessment, ethical hacking concepts, and Python automation.',
      750,
      395,
      1210,
      48
    );

    // 4 Dossier Specification Chips
    const chips = [
      { label: 'DEGREE & INSTITUTION', val: 'B.E. Computer Science & Engineering — Gnanamani College of Technology' },
      { label: 'ACADEMIC TIMELINE', val: 'Expected Graduation: May 2027  ·  Verified Cumulative GPA: 7.2 / 10.0' },
      { label: 'CORE SPECIALIZATION', val: 'OWASP Top 10, Vulnerability Assessment, Web Security Labs & Python Tooling' },
      { label: 'CAREER OBJECTIVE', val: 'Seeking Entry-Level Cybersecurity Analyst, Junior Developer or SOC Internships' }
    ];

    chips.forEach((c, idx) => {
      const cy = 540 + idx * 95;
      drawCard(ctx, 750, cy, 1210, 80, 10, cardBg, cardBorder, 1);
      ctx.fillStyle = '#E10620';
      ctx.fillRect(750, cy, 6, 80);
      ctx.fillStyle = '#FF3548';
      ctx.font = '800 24px "JetBrains Mono", monospace';
      ctx.fillText(c.label, 775, cy + 34);
      ctx.fillStyle = '#F2F4F7';
      ctx.font = '600 26px Inter, sans-serif';
      ctx.fillText(c.val, 775, cy + 64);
    });
  }

  // ── CHAPTER 2: EDUCATION (KM 2.0) ────────────────────────────────
  else if (data.category === 'education') {
    ctx.fillStyle = '#090B0E';
    ctx.font = '900 78px Inter, sans-serif';
    ctx.fillText('ACADEMIC FOUNDATIONS', 80, 210);

    ctx.fillStyle = '#626C78';
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('Gnanamani College of Technology, Namakkal  ·  May 2027  ·  GPA: 7.2', 80, 265);

    // Two Columns: Left = Degree Credentials, Right = Core Coursework
    // Left Box (W: 880)
    drawCard(ctx, 80, 310, 890, 620, 16, cardBg, cardBorder, 1);
    ctx.fillStyle = '#E10620';
    ctx.fillRect(80, 310, 8, 620);
    ctx.fillStyle = '#090B0E';
    ctx.font = '800 38px Inter, sans-serif';
    ctx.fillText('DEGREE & INSTITUTION', 120, 375);

    ctx.fillStyle = '#E10620';
    ctx.font = '800 28px "JetBrains Mono", monospace';
    ctx.fillText('BACHELOR OF ENGINEERING (B.E.)', 120, 435);

    ctx.fillStyle = '#090B0E';
    ctx.font = '700 32px Inter, sans-serif';
    wrapText(ctx, 'Computer Science & Engineering', 120, 485, 810, 42);

    ctx.fillStyle = '#626C78';
    ctx.font = '500 28px Inter, sans-serif';
    wrapText(ctx, 'Institution: Gnanamani College of Technology, Namakkal, Tamil Nadu, India.', 120, 560, 810, 42);
    wrapText(ctx, 'Academic Standing: First Class Record (GPA 7.2 / 10.0).', 120, 660, 810, 42);
    wrapText(ctx, 'Rigorous curriculum combining algorithmic foundations, networking protocols, systems programming, and application security.', 120, 740, 810, 42);

    // Right Box (W: 950)
    drawCard(ctx, 1010, 310, 958, 620, 16, cardBg, cardBorder, 1);
    ctx.fillStyle = '#E10620';
    ctx.fillRect(1010, 310, 8, 620);
    ctx.fillStyle = '#090B0E';
    ctx.font = '800 38px Inter, sans-serif';
    ctx.fillText('SPECIALIZED COURSEWORK', 1050, 375);

    const courses = [
      {
        title: 'Ethical Hacking & Penetration Testing',
        desc: 'Vulnerability identification, attack surfaces, manual testing methods, and practical defensive countermeasures across web targets.'
      },
      {
        title: 'Computer Networks',
        desc: 'Protocol stack analysis (TCP/IP, UDP, DNS, HTTP/S), packet flow mechanics, network security principles, and perimeter defense.'
      },
      {
        title: 'Operating Systems',
        desc: 'Process concurrency, virtual memory architecture, Linux terminal administration, shell scripting, and Windows security internals.'
      }
    ];

    courses.forEach((crs, idx) => {
      const cy = 425 + idx * 165;
      drawCard(ctx, 1050, cy, 880, 140, 10, '#FFFFFF', cardBorder, 1);
      ctx.fillStyle = '#E10620';
      ctx.font = '800 28px "JetBrains Mono", monospace';
      ctx.fillText(`${idx + 1}. ${crs.title}`, 1075, cy + 42);
      ctx.fillStyle = '#485360';
      ctx.font = '500 24px Inter, sans-serif';
      wrapText(ctx, crs.desc, 1075, cy + 82, 830, 34);
    });
  }

  // ── CHAPTER 3: SKILLS JUNCTION (KM 3.0) ──────────────────────────
  else if (data.category === 'skills') {
    ctx.fillStyle = '#090B0E';
    ctx.font = '900 78px Inter, sans-serif';
    ctx.fillText('TECHNICAL SKILLS JUNCTION', 80, 210);

    ctx.fillStyle = '#626C78';
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('Verified Competency Matrix // 4 Core Technical Domains', 80, 265);

    const quadrants = [
      {
        title: 'PROGRAMMING LANGUAGES',
        accent: '#E10620',
        items: ['Python (Automation & Tooling)', 'Java (Object-Oriented Architecture)', 'C (Low-Level Systems & Memory)']
      },
      {
        title: 'APPLICATION SECURITY',
        accent: '#FF3548',
        items: ['Web App Security & OWASP Top 10', 'Vulnerability Assessment Labs', 'SQL Injection (SQLi) & XSS Concepts', 'Authentication & Session Flaws']
      },
      {
        title: 'OPERATING SYSTEMS',
        accent: '#E10620',
        items: ['Linux (Basic Terminal Administration)', 'Bash Scripting Foundations', 'Windows Internals & Configuration']
      },
      {
        title: 'DEVELOPMENT & TOOLS',
        accent: '#FF3548',
        items: ['Git Version Control & Workflows', 'Command Line Automation', 'REST API Architecture & Testing']
      }
    ];

    quadrants.forEach((q, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const qx = 80 + col * 970;
      const qy = 310 + row * 315;

      drawCard(ctx, qx, qy, 930, 290, 14, cardBg, cardBorder, 1);
      ctx.fillStyle = q.accent;
      ctx.fillRect(qx, qy, 8, 290);

      ctx.fillStyle = '#090B0E';
      ctx.font = '800 32px "JetBrains Mono", monospace';
      ctx.fillText(q.title, qx + 35, qy + 50);

      ctx.fillStyle = '#E10620';
      ctx.fillRect(qx + 35, qy + 65, 360, 4);

      q.items.forEach((item, itemIdx) => {
        ctx.fillStyle = '#E10620';
        ctx.beginPath();
        ctx.arc(qx + 45, qy + 115 + itemIdx * 45, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#171B20';
        ctx.font = '600 26px Inter, sans-serif';
        ctx.fillText(item, qx + 65, qy + 122 + itemIdx * 45);
      });
    });
  }

  // ── CHAPTER 4: FEATURED PROJECTS (KM 4.0) ────────────────────────
  else if (data.category === 'project') {
    ctx.fillStyle = '#090B0E';
    ctx.font = '900 78px Inter, sans-serif';
    ctx.fillText('FEATURED ENGINEERING PROJECTS', 80, 210);

    ctx.fillStyle = '#626C78';
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('Production Platforms & Prototype Systems // Verified Architectures', 80, 265);

    const projectCards = [
      {
        name: 'LORRYBOOK / RDA',
        badge: 'FLEET LOGISTICS PLATFORM',
        tech: 'React · Node.js · PostgreSQL · Tailwind',
        bullets: [
          'Driver queue management system',
          'Automated route booking & dispatch',
          'Geofenced gate check-in triggers',
          'Trip sheet generation & audit logs'
        ]
      },
      {
        name: 'NEXUS ATS',
        badge: 'TALENT SCREENING ENGINE',
        tech: 'TypeScript · React · FastAPI · PostgreSQL',
        bullets: [
          'Automated resume parsing engine',
          'Blind hiring filter masking demographics',
          'Standardized scoring rubrics for hiring',
          'Structured candidate evaluation pipelines'
        ]
      },
      {
        name: 'RECALL AI',
        badge: 'MULTI-AGENT RAG PROTOTYPE',
        tech: 'Python · FastAPI · LangChain · Vector DB',
        bullets: [
          'Collegiate AI hackathon prototype',
          'Hierarchical document vector retrieval',
          'Citation ground-truth validation loop',
          'Asynchronous multi-agent synthesis'
        ]
      }
    ];

    projectCards.forEach((p, idx) => {
      const px = 80 + idx * 645;
      const py = 310;
      drawCard(ctx, px, py, 615, 620, 16, cardBg, cardBorder, 1);
      ctx.fillStyle = idx === 1 ? '#FF3548' : '#E10620';
      ctx.fillRect(px, py, 615, 8);

      // Card Header
      ctx.fillStyle = '#090B0E';
      ctx.font = '900 38px Inter, sans-serif';
      ctx.fillText(p.name, px + 30, py + 65);

      // Badge
      drawCard(ctx, px + 30, py + 85, 420, 40, 8, idx === 1 ? '#FF354815' : '#E1062015', idx === 1 ? '#FF3548' : '#E10620', 1.5);
      ctx.fillStyle = idx === 1 ? '#FF3548' : '#E10620';
      ctx.font = '800 20px "JetBrains Mono", monospace';
      ctx.fillText(p.badge, px + 45, py + 112);

      // Tech Stack
      ctx.fillStyle = '#626C78';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      wrapText(ctx, p.tech, px + 30, py + 165, 555, 30);

      ctx.fillStyle = '#D0D7DE';
      ctx.fillRect(px + 30, py + 225, 555, 2);

      // Bullets
      p.bullets.forEach((b, bIdx) => {
        const by = py + 270 + bIdx * 82;
        ctx.fillStyle = '#E10620';
        ctx.beginPath();
        ctx.arc(px + 40, by - 6, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#171B20';
        ctx.font = '500 25px Inter, sans-serif';
        wrapText(ctx, b, px + 60, by, 520, 34);
      });
    });
  }

  // ── CHAPTER 5: INTERNSHIP EXPERIENCE (KM 5.0) ────────────────────
  else if (data.category === 'experience') {
    ctx.fillStyle = '#090B0E';
    ctx.font = '900 78px Inter, sans-serif';
    ctx.fillText('PROFESSIONAL INTERNSHIPS', 80, 210);

    ctx.fillStyle = '#626C78';
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('Verified Software Engineering Tenures // Cybernaut & ELITA', 80, 265);

    const internships = [
      {
        company: 'CYBERNAUT',
        location: 'Karur, Tamil Nadu, India',
        role: 'Python Developer Intern',
        period: 'July 2024 — Present',
        bullets: [
          'Developed and maintained modular Python scripts with a focus on clean, efficient, and readable code.',
          'Debugged applications and resolved logical and runtime errors across internal utilities.',
          'Gained direct exposure to writing maintainable code practices relevant to security tooling and automation.',
          'Participated in code reviews and adopted defensive error handling conventions.'
        ]
      },
      {
        company: 'ELITA',
        location: 'Bangalore, Karnataka, India',
        role: 'Web & App Development Intern',
        period: 'July 2025 — August 2025',
        bullets: [
          'Created reusable UI components, cutting development sprint time for new feature pages by ~25%.',
          'Learned fundamentals of client-server interaction and scalable web application structures.',
          'Gained awareness of common web security vulnerabilities through active development exposure.',
          'Collaborated with senior engineers on frontend state flows and responsive performance.'
        ]
      }
    ];

    internships.forEach((exp, idx) => {
      const ex = 80 + idx * 970;
      const ey = 310;
      drawCard(ctx, ex, ey, 930, 620, 16, cardBg, cardBorder, 1);
      ctx.fillStyle = idx === 0 ? '#E10620' : '#FF3548';
      ctx.fillRect(ex, ey, 8, 620);

      // Company Name
      ctx.fillStyle = '#090B0E';
      ctx.font = '900 48px Inter, sans-serif';
      ctx.fillText(exp.company, ex + 35, ey + 70);

      // Role & Period
      ctx.fillStyle = '#E10620';
      ctx.font = '800 30px "JetBrains Mono", monospace';
      ctx.fillText(exp.role, ex + 35, ey + 120);

      ctx.fillStyle = '#626C78';
      ctx.font = '700 24px "JetBrains Mono", monospace';
      ctx.fillText(`${exp.period}  ·  ${exp.location}`, ex + 35, ey + 160);

      ctx.fillStyle = '#D0D7DE';
      ctx.fillRect(ex + 35, ey + 185, 850, 2);

      // Responsibilities
      exp.bullets.forEach((b, bIdx) => {
        const by = ey + 235 + bIdx * 96;
        ctx.fillStyle = '#E10620';
        ctx.beginPath();
        ctx.arc(ex + 45, by - 6, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#171B20';
        ctx.font = '500 26px Inter, sans-serif';
        wrapText(ctx, b, ex + 70, by, 820, 38);
      });
    });
  }

  // ── CHAPTER 6: CYBERSECURITY LAB (KM 6.0) ────────────────────────
  else if (data.category === 'cybersecurity') {
    ctx.fillStyle = '#F2F4F7';
    ctx.font = '900 78px Inter, sans-serif';
    ctx.fillText('CYBERSECURITY LAB & INVOLVEMENT', 80, 210);

    ctx.fillStyle = '#FF3548';
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('Hands-on Vulnerability Labs, CTF Competitions & Campus Leadership', 80, 265);

    // Two Columns (Dark Theme)
    // Left: Practical Vulnerability Assessment
    drawCard(ctx, 80, 310, 930, 560, 16, cardBg, cardBorder, 1);
    ctx.fillStyle = '#E10620';
    ctx.fillRect(80, 310, 8, 560);
    ctx.fillStyle = '#F2F4F7';
    ctx.font = '800 38px Inter, sans-serif';
    ctx.fillText('PRACTICAL LAB EXPOSURE', 120, 375);

    const secBullets = [
      'Practiced web application security testing using intentionally vulnerable platforms and lab environments.',
      'Explored OWASP Top 10 vulnerabilities including SQL Injection (SQLi), Cross-Site Scripting (XSS), and authentication flaws.',
      'Developed custom Python automation scripts for testing, payload validation, and reconnaissance tasks.',
      'Studied secure development lifecycle principles to eliminate security vulnerabilities in code before deployment.'
    ];

    secBullets.forEach((b, bIdx) => {
      const by = 425 + bIdx * 106;
      ctx.fillStyle = '#E10620';
      ctx.beginPath();
      ctx.arc(130, by - 6, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#DCE2E8';
      ctx.font = '500 25px Inter, sans-serif';
      wrapText(ctx, b, 155, by, 810, 36);
    });

    // Right: Cybersecurity Club & CTF Challenges
    drawCard(ctx, 1050, 310, 918, 560, 16, cardBg, cardBorder, 1);
    ctx.fillStyle = '#FF3548';
    ctx.fillRect(1050, 310, 8, 560);
    ctx.fillStyle = '#F2F4F7';
    ctx.font = '800 38px Inter, sans-serif';
    ctx.fillText('CAMPUS CLUB & CTF COMPETITIONS', 1090, 375);

    const clubBullets = [
      'Cybersecurity Club Member — Gnanamani College of Technology, Namakkal (August 2022 – May 2024).',
      'Actively participated in collegiate Capture The Flag (CTF) challenges focusing on web exploitation and cryptography.',
      'Gained hands-on exposure to vulnerability identification, attack surface mapping, and safe mitigation.',
      'Organized peer learning sessions on safe web application architecture and defense-in-depth strategies.'
    ];

    clubBullets.forEach((b, bIdx) => {
      const by = 425 + bIdx * 106;
      ctx.fillStyle = '#FF3548';
      ctx.beginPath();
      ctx.arc(1100, by - 6, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#DCE2E8';
      ctx.font = '500 25px Inter, sans-serif';
      wrapText(ctx, b, 1125, by, 800, 36);
    });

    // Bottom Full-Width Strip: Interests & Languages
    drawCard(ctx, 80, 895, 1888, 72, 12, cardBg, cardBorder, 1);
    ctx.fillStyle = '#E10620';
    ctx.fillRect(80, 895, 8, 72);
    ctx.fillStyle = '#FF3548';
    ctx.font = '800 24px "JetBrains Mono", monospace';
    ctx.fillText('RESEARCH INTERESTS & LANGUAGES:', 115, 940);
    ctx.fillStyle = '#F2F4F7';
    ctx.font = '600 26px Inter, sans-serif';
    ctx.fillText('Cybersecurity Research · Threat Analysis · API Security   |   Languages: English (Professional), Tamil (Native)', 640, 940);
  }

  // ── CHAPTER 7: CONTACT & DISPATCH (KM 7.0) ───────────────────────
  else if (data.category === 'destination') {
    ctx.fillStyle = '#090B0E';
    ctx.font = '900 78px Inter, sans-serif';
    ctx.fillText('DIRECT CONTACT & DISPATCH TERMINAL', 80, 210);

    ctx.fillStyle = '#E10620';
    ctx.font = '700 34px "JetBrains Mono", monospace';
    ctx.fillText('Open for Entry-Level Cybersecurity Roles, SOC Analyst & Developer Positions', 80, 265);

    // Left Box: Direct Communications
    drawCard(ctx, 80, 310, 930, 620, 16, cardBg, cardBorder, 1);
    ctx.fillStyle = '#E10620';
    ctx.fillRect(80, 310, 8, 620);
    ctx.fillStyle = '#090B0E';
    ctx.font = '800 38px Inter, sans-serif';
    ctx.fillText('DIRECT COMMUNICATION CHANNELS', 120, 380);

    const comms = [
      { label: 'EMAIL ADDRESS', val: 'santhoshkumar160706@gmail.com' },
      { label: 'DIRECT PHONE', val: '+91 9345402493' },
      { label: 'GEOGRAPHIC BASE', val: 'Namakkal, Tamil Nadu, India' },
      { label: 'AVAILABILITY', val: 'Immediate Internships / May 2027 Full-Time Roles' }
    ];

    comms.forEach((c, idx) => {
      const cy = 420 + idx * 125;
      drawCard(ctx, 120, cy, 845, 95, 10, '#FFFFFF', cardBorder, 1);
      ctx.fillStyle = '#E10620';
      ctx.font = '800 22px "JetBrains Mono", monospace';
      ctx.fillText(c.label, 145, cy + 36);
      ctx.fillStyle = '#090B0E';
      ctx.font = '700 28px Inter, sans-serif';
      ctx.fillText(c.val, 145, cy + 72);
    });

    // Right Box: Verified Digital Profiles
    drawCard(ctx, 1050, 310, 918, 620, 16, cardBg, cardBorder, 1);
    ctx.fillStyle = '#FF3548';
    ctx.fillRect(1050, 310, 8, 620);
    ctx.fillStyle = '#090B0E';
    ctx.font = '800 38px Inter, sans-serif';
    ctx.fillText('VERIFIED DIGITAL PROFILES', 1090, 380);

    const profiles = [
      { label: 'LINKEDIN PROFILE', val: 'linkedin.com/in/santhosh-kumar-8681612a4' },
      { label: 'GITHUB REPOSITORY', val: 'github.com/santhoshkumariicse-gif' },
      { label: 'PRODUCTION PORTFOLIO', val: 'santhoshkumariicse-gif.github.io/portfolio/' },
      { label: 'VERIFIED CREDENTIAL', val: 'Gnanamani College of Technology · CSE GPA 7.2' }
    ];

    profiles.forEach((p, idx) => {
      const py = 420 + idx * 125;
      drawCard(ctx, 1090, py, 835, 95, 10, '#FFFFFF', cardBorder, 1);
      ctx.fillStyle = '#FF3548';
      ctx.font = '800 22px "JetBrains Mono", monospace';
      ctx.fillText(p.label, 1115, py + 36);
      ctx.fillStyle = '#090B0E';
      ctx.font = '700 28px Inter, sans-serif';
      ctx.fillText(p.val, 1115, py + 72);
    });
  }

  // 3. Bottom Engineering Telemetry Bar (Y: 1045 to 1152)
  ctx.fillStyle = '#171B20';
  ctx.fillRect(0, 1045, canvas.width, 107);

  ctx.fillStyle = '#F2F4F7';
  ctx.font = '800 28px "JetBrains Mono", monospace';
  ctx.fillText(`THE ROAD OF SANTHOSH  ·  SECTION ${data.id.replace('km-', '').padStart(2, '0').toUpperCase()}  ·  ENGINEERING DOSSIER`, 80, 1110);

  ctx.fillStyle = '#E10620';
  ctx.font = '800 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`KM ${data.km.toFixed(1)} / 7.0  ·  STATUS: VERIFIED`, 1968, 1110);
  ctx.textAlign = 'left';

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  return texture;
};

const SingleBillboard: React.FC<SingleBillboardProps> = ({ data, onSelect }) => {
  const meshRef = useRef<THREE.Group>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const { camera } = useThree();
  const { currentSection } = useHighwayState();

  const isActive = Math.abs(currentSection.km - data.km) < 0.45;

  useEffect(() => {
    let isMounted = true;
    createBillboardTexture(data).then((canvasTexture) => {
      if (!isMounted || !canvasTexture) return;
      setTexture(canvasTexture);
    });
    return () => {
      isMounted = false;
    };
  }, [data.id, data.imageAsset]);

  // Compute 3D Position and Orientation along the Spline
  const { position, rotationY, width, height } = useMemo(() => {
    const t = data.progress;
    const pt = HIGHWAY_SPLINE.getPointAt(t);
    const tangent = HIGHWAY_SPLINE.getTangentAt(t).normalize();
    const upVector = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(tangent, upVector).normalize();

    const w = 18.0;
    const h = 10.125; // Exact 16:9 widescreen mapping to 2048x1152 canvas
    const isCenter = data.side === 'overhead' || data.km >= 6.8;
    const lateral = isCenter ? 0.0 : (data.lateralOffset ?? (data.side === 'left' ? -13.0 : 13.0));
    const yPos = isCenter ? 15.8 : 8.5;

    const finalPos = pt.clone().addScaledVector(right, lateral);
    finalPos.y += yPos;

    // Angle perpendicular to tangent + inward angle toward driver
    const baseAngle = Math.atan2(tangent.x, tangent.z) + Math.PI;
    const inwardAngle = isCenter ? 0.0 : (lateral < 0 ? 0.26 : -0.26); // ~15 deg inward
    const rotY = baseAngle + inwardAngle;

    return {
      position: [finalPos.x, finalPos.y, finalPos.z] as [number, number, number],
      rotationY: rotY,
      width: w,
      height: h
    };
  }, [data]);

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    const dist = camera.position.distanceTo(meshRef.current.position);
    const isNearby = dist < 75;

    if (glowRef.current) {
      const glowMat = glowRef.current.material as THREE.MeshBasicMaterial;
      if (glowMat) {
        const targetOpacity = isActive || hovered
          ? 0.75 + Math.sin(state.clock.elapsedTime * 4) * 0.2
          : (isNearby ? 0.35 : 0.15);
        glowMat.opacity = THREE.MathUtils.damp(glowMat.opacity, targetOpacity, 6, delta);
      }
    }

    const targetScale = hovered ? 1.03 : (isActive ? 1.015 : 1.0);
    meshRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), delta * 8);
  });

  const handleClick = (e: any) => {
    e.stopPropagation();
    SoundFX.playClick();
    onSelect(data);
  };

  const handlePointerOver = (e: any) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
    setHovered(true);
    SoundFX.playHover();
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'auto';
    setHovered(false);
  };

  const isKM1Personal = data.id === 'km-1';
  const isDarkFrame = data.category === 'profile' || data.category === 'cybersecurity';
  const frameColor = isDarkFrame ? '#171B20' : '#F2F4F7';
  const frameMetalness = isDarkFrame ? 0.88 : 0.4;
  const frameRoughness = isDarkFrame ? 0.22 : 0.35;

  return (
    <group
      ref={meshRef}
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={handleClick}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
    >
      {/* 1. Structural Truss Framework / Backing Frame */}
      <mesh position={[0, 0, -0.4]}>
        <boxGeometry args={[width + 0.8, height + 0.8, 0.6]} />
        <meshStandardMaterial
          color={frameColor}
          metalness={frameMetalness}
          roughness={frameRoughness}
        />
      </mesh>

      {/* 2. Perimeter Glow Border */}
      <mesh ref={glowRef} position={[0, 0, -0.05]}>
        <planeGeometry args={[width + 1.2, height + 1.2]} />
        <meshBasicMaterial
          color={data.accentColor}
          transparent
          opacity={0.25}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* 3. Main High-Resolution Billboard Display Surface (Exact 16:9) */}
      <mesh position={[0, 0, 0.02]}>
        <planeGeometry args={[width, height]} />
        {texture ? (
          <meshBasicMaterial
            map={texture}
            side={THREE.DoubleSide}
          />
        ) : (
          <meshStandardMaterial
            color={frameColor}
            roughness={0.6}
            metalness={0.3}
            side={THREE.DoubleSide}
          />
        )}
      </mesh>

      {/* Dedicated High-CRI Natural Spotlight for KM 1 Personal Photo Billboard */}
      {isKM1Personal && (
        <group position={[0, height / 2 + 1.5, 3]}>
          <pointLight color="#F4FBF7" intensity={2.8} distance={24} />
          <pointLight color="#FF3548" intensity={0.6} distance={16} position={[0, -height, 1]} />
        </group>
      )}

      {/* 4. Top Gantry Indicator Bar with Milestone Code */}
      <group position={[0, height / 2 + 0.6, 0.1]}>
        <mesh>
          <boxGeometry args={[width, 0.8, 0.3]} />
          <meshStandardMaterial color={frameColor} metalness={frameMetalness} roughness={frameRoughness} />
        </mesh>
        <mesh position={[0, 0, 0.18]}>
          <planeGeometry args={[width * 0.95, 0.12]} />
          <meshBasicMaterial color={data.accentColor} />
        </mesh>
      </group>

      {/* 5. Bottom Status Plate with Stat Badge */}
      <group position={[0, -height / 2 - 0.6, 0.1]}>
        <mesh>
          <boxGeometry args={[width, 0.8, 0.3]} />
          <meshStandardMaterial color={frameColor} metalness={frameMetalness} roughness={frameRoughness} />
        </mesh>
        <mesh position={[0, 0, 0.18]}>
          <planeGeometry args={[width * 0.95, 0.12]} />
          <meshBasicMaterial color={data.accentColor} />
        </mesh>
      </group>

      {/* 6. Ground Support Pylons (if side billboard) */}
      {data.side !== 'overhead' && (
        <group position={[0, -height / 2 - 3.5, -0.4]}>
          <mesh position={[-width * 0.35, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.35, 7.0, 12]} />
            <meshStandardMaterial color="#20252C" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[width * 0.35, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.35, 7.0, 12]} />
            <meshStandardMaterial color="#20252C" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      )}

      {/* 7. Overhead Arch Support Columns (if overhead billboard) */}
      {data.side === 'overhead' && (
        <group position={[0, -height / 2 - 6.0, -0.4]}>
          <mesh position={[-width / 2 - 1.5, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.6, 16.0, 12]} />
            <meshStandardMaterial color="#20252C" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[width / 2 + 1.5, 0, 0]}>
            <cylinderGeometry args={[0.45, 0.6, 16.0, 12]} />
            <meshStandardMaterial color="#20252C" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>
      )}
    </group>
  );
};

export interface HighwayBillboardsMeshProps {
  onSelectMilestone: (data: HighwayMilestoneData) => void;
}

export const HighwayBillboardsMesh: React.FC<HighwayBillboardsMeshProps> = ({ onSelectMilestone }) => {
  return (
    <group name="HighwayMilestoneBillboards">
      {DETAILED_HIGHWAY_MILESTONES.filter(m => m.id !== 'km-0').map((milestone) => (
        <SingleBillboard
          key={milestone.id}
          data={milestone}
          onSelect={onSelectMilestone}
        />
      ))}
    </group>
  );
};
