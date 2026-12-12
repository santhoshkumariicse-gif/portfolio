const fs = require('fs');
const path = require('path');
const { spawn, execSync } = require('child_process');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const scratchDir = 'C:\\Users\\santh\\.gemini\\antigravity\\brain\\da8f135c-d930-4264-9932-c5eda8c7674d\\scratch';
const CDP_PORT = 9249;
const PREVIEW_PORT = 4173;
const BASE_URL = `http://localhost:${PREVIEW_PORT}/portfolio/`;

function assert(cond, msg) {
  if (!cond) {
    throw new Error(`ASSERTION FAILED: ${msg}`);
  }
}

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Preview server did not become ready at ${url}`);
}

async function run() {
  let preview = null;
  let edge = null;
  let ws = null;

  const results = {
    passed: [],
    failed: [],
    homepageResponsive: {},
    matrix21: [],
    pauseMidTransition: null,
    pauseStationary: null,
    interactiveMode: null,
    audioSync: null,
    roundTripMemory: [],
    consoleErrors: [],
    failedRequests: []
  };

  try {
    console.log('1. Starting Vite preview server on port', PREVIEW_PORT);
    preview = spawn('cmd.exe', ['/c', 'npx', 'vite', 'preview', '--port', String(PREVIEW_PORT), '--strictPort'], {
      cwd: path.resolve(__dirname, '..'),
      stdio: 'pipe'
    });
    await waitForServer(BASE_URL);

    console.log('2. Launching headless Edge via CDP...');
    edge = spawn(edgePath, [
      '--headless=new',
      `--remote-debugging-port=${CDP_PORT}`,
      '--disable-gpu',
      '--no-first-run',
      '--no-default-browser-check',
      BASE_URL
    ]);

    await new Promise((r) => setTimeout(r, 2500));
    const listRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json`);
    const targets = await listRes.json();
    const pageTarget = targets.find((t) => t.url.includes(String(PREVIEW_PORT)));
    assert(pageTarget, 'CDP page target not found');

    ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));

    let msgId = 1;
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        const text = (msg.params.args || []).map((a) => a.value ?? a.description ?? a.type).join(' ');
        results.consoleErrors.push(text);
      }
      if (msg.method === 'Runtime.exceptionThrown') {
        results.consoleErrors.push(
          msg.params.exceptionDetails?.exception?.description || msg.params.exceptionDetails?.text || 'Exception'
        );
      }
      if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) {
        results.failedRequests.push({ url: msg.params.response.url, status: msg.params.response.status });
      }
    });

    const send = (method, params = {}) =>
      new Promise((res, rej) => {
        const cur = msgId++;
        const onMsg = (ev) => {
          const m = JSON.parse(ev.data);
          if (m.id === cur) {
            ws.removeEventListener('message', onMsg);
            if (m.error) rej(new Error(m.error.message));
            else res(m.result);
          }
        };
        ws.addEventListener('message', onMsg);
        ws.send(JSON.stringify({ id: cur, method, params }));
      });

    const evaluate = async (expression) => {
      const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (res.exceptionDetails) {
        throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
      }
      return res.result ? res.result.value : undefined;
    };

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');
    await send('Page.reload', { ignoreCache: true });
    for (let w = 0; w < 25; w++) {
      if (await evaluate(`document.querySelector('h1')?.textContent?.trim() === 'SANTHOSH KUMAR M'`)) break;
      await new Promise((r) => setTimeout(r, 250));
    }

    // ── TEST 1: Homepage Responsive & SAN AI Badge Bounds ──────────
    console.log('3. Testing Homepage responsive viewports...');
    for (const vp of [
      { name: 'desktop_1920x1080', w: 1920, h: 1080, mobile: false },
      { name: 'laptop_1366x768', w: 1366, h: 768, mobile: false },
      { name: 'laptop_1280x720', w: 1280, h: 720, mobile: false },
      { name: 'mobile_390x844', w: 390, h: 844, mobile: true },
      { name: 'mobile_375x667', w: 375, h: 667, mobile: true },
      { name: 'mobile_360x800', w: 360, h: 800, mobile: true }
    ]) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: vp.w, height: vp.h, deviceScaleFactor: vp.mobile ? 2 : 1, mobile: vp.mobile
      });
      await new Promise((r) => setTimeout(r, 900));
      const hm = await evaluate(`(() => {
        const aiCore = document.querySelector('[aria-label="Toggle SAN AI Assistant Interface"]');
        const badge = aiCore?.querySelector('div:last-child');
        const rect = badge?.getBoundingClientRect();
        return {
          scrollW: document.documentElement.scrollWidth,
          clientW: document.documentElement.clientWidth,
          badgeLeft: rect ? Math.round(rect.left) : 0,
          badgeRight: rect ? Math.round(rect.right) : 0,
          innerW: window.innerWidth,
          h1: document.querySelector('h1')?.textContent?.trim()
        };
      })()`);
      assert(hm.h1 === 'SANTHOSH KUMAR M', `${vp.name}: H1 mismatch`);
      assert(hm.scrollW <= hm.clientW + 1, `${vp.name}: Horizontal overflow (${hm.scrollW} > ${hm.clientW})`);
      assert(hm.badgeLeft >= 0 && hm.badgeRight <= hm.innerW, `${vp.name}: SAN AI badge clipped (${hm.badgeLeft}..${hm.badgeRight} in ${hm.innerW})`);
      results.homepageResponsive[vp.name] = hm;

      if (vp.mobile && fs.existsSync(scratchDir)) {
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(scratchDir, `verified_home_${vp.name}.png`), Buffer.from(shot.data, 'base64'));
      }
    }
    results.passed.push('Homepage Responsive & Mobile HUD');

    // ── TEST 2: Audio Synchronization Homepage -> Highway -> Home ───
    console.log('4. Testing Audio state synchronization...');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    const initMuted = await evaluate(`window.__SOUND_FX__.getMuted()`);
    assert(initMuted === true, 'Initial audio must be muted');

    // Unmute on Homepage
    await evaluate(`document.querySelector('button[aria-label="Unmute Sound"]').click()`);
    await new Promise((r) => setTimeout(r, 200));
    const homeUnmuted = await evaluate(`window.__SOUND_FX__.getMuted()`);
    assert(homeUnmuted === false, 'Homepage unmute should update SoundFX');

    // Enter Highway via VIEW JOURNEY + Skip Transition
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('VIEW JOURNEY')).click()`);
    await new Promise((r) => setTimeout(r, 300));
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Skip Transition')).click()`);
    await new Promise((r) => setTimeout(r, 3200));

    const highwaySyncedUnmuted = await evaluate(`({
      sfxMuted: window.__SOUND_FX__.getMuted(),
      muteBtnLabel: document.querySelector('button[aria-label*="Sound"]')?.getAttribute('aria-label')
    })`);
    assert(highwaySyncedUnmuted.sfxMuted === false, 'Highway should inherit unmuted state');
    assert(highwaySyncedUnmuted.muteBtnLabel === 'Mute Sound', 'Highway button should show Mute Sound');

    // Return Home -> ambient must stop; then mute back on Homepage
    await evaluate(`document.querySelector('button[aria-label="Return to 3D Universe Home"]').click()`);
    await new Promise((r) => setTimeout(r, 600));
    const afterReturn = await evaluate(`({
      onHome: !!document.querySelector('h1'),
      ambientPaused: window.__SOUND_FX__.highwayAmbientAudio ? window.__SOUND_FX__.highwayAmbientAudio.paused : true,
      homeBtnLabel: document.querySelector('button[aria-label*="Sound"]')?.getAttribute('aria-label')
    })`);
    assert(afterReturn.onHome && afterReturn.ambientPaused === true, 'Ambient audio must stop on Return Home');
    assert(afterReturn.homeBtnLabel === 'Mute Sound', 'Homepage button must stay synchronized');

    // Mute on Homepage -> re-enter Highway cleanly
    await evaluate(`document.querySelector('button[aria-label="Mute Sound"]').click()`);
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('VIEW JOURNEY')).click()`);
    await new Promise((r) => setTimeout(r, 250));
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Skip Transition')).click()`);
    await new Promise((r) => setTimeout(r, 3200));
    results.audioSync = { initMuted, homeUnmuted, highwaySyncedUnmuted, afterReturn };
    results.passed.push('Audio State & Cleanup');

    // ── TEST 3: Pause / Resume Mid-Transition & Stationary ─────────
    console.log('5. Testing Pause / Resume camera freeze & navigation unlock...');
    await evaluate(`document.querySelector('button[aria-label="Next Section"]').click()`);
    await new Promise((r) => setTimeout(r, 250));
    await evaluate(`document.querySelector('button[aria-label="Pause cinematic journey"]').click()`);
    await new Promise((r) => setTimeout(r, 80));

    const pMid1 = await evaluate(`({
      pos: window.__THREE_CAMERA__.position.toArray(),
      quat: window.__THREE_CAMERA__.quaternion.toArray(),
      nextDisabled: document.querySelector('button[aria-label="Next Section"]')?.disabled,
      prevDisabled: document.querySelector('button[aria-label="Previous Section"]')?.disabled,
      pip0Disabled: document.querySelector('button[aria-label="Jump to Section 01"]')?.disabled
    })`);
    await new Promise((r) => setTimeout(r, 1050));
    const pMid2 = await evaluate(`({
      pos: window.__THREE_CAMERA__.position.toArray(),
      quat: window.__THREE_CAMERA__.quaternion.toArray()
    })`);
    const posDrift = Math.max(...pMid1.pos.map((v, i) => Math.abs(v - pMid2.pos[i])));
    const quatDrift = Math.max(...pMid1.quat.map((v, i) => Math.abs(v - pMid2.quat[i])));
    assert(posDrift < 1e-6 && quatDrift < 1e-6, `Paused mid-transition camera drifted! pos=${posDrift}, quat=${quatDrift}`);
    assert(pMid1.nextDisabled === false && pMid1.prevDisabled === false && pMid1.pip0Disabled === false, 'Nav controls remained locked while paused');

    await evaluate(`document.querySelector('button[aria-label="Resume cinematic journey"]').click()`);
    await new Promise((r) => setTimeout(r, 2300));
    const settledAfterResume = await evaluate(`document.querySelector('nav')?.textContent?.includes('02')`);
    assert(settledAfterResume, 'Resume should finish settling at Section 02');
    results.pauseMidTransition = { posDrift, quatDrift, controlsUnlocked: true, settledAfterResume };

    // Stationary pause check
    await evaluate(`document.querySelector('button[aria-label="Pause cinematic journey"]').click()`);
    await new Promise((r) => setTimeout(r, 50));
    const pStat1 = await evaluate(`window.__THREE_CAMERA__.position.toArray()`);
    await new Promise((r) => setTimeout(r, 1000));
    const pStat2 = await evaluate(`window.__THREE_CAMERA__.position.toArray()`);
    const statDrift = Math.max(...pStat1.map((v, i) => Math.abs(v - pStat2[i])));
    assert(statDrift < 1e-6, `Stationary paused camera drifted (${statDrift})`);
    await evaluate(`document.querySelector('button[aria-label="Resume cinematic journey"]').click()`);
    results.pauseStationary = { statDrift };
    results.passed.push('Pause / Resume Freeze & Nav Unlock');

    // ── TEST 4: Interactive Mode + Drag + Billboard Click Inspector ─
    console.log('6. Testing Interactive Mode & Billboard Click Inspector...');
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Interactive').click()`);
    await new Promise((r) => setTimeout(r, 300));

    const camBeforeDrag = await evaluate(`window.__THREE_CAMERA__.position.toArray()`);
    // Dispatch mouse drag on canvas
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 640, y: 360, button: 'left', clickCount: 1 });
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 500, y: 310, button: 'left' });
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 500, y: 310, button: 'left' });
    await new Promise((r) => setTimeout(r, 400));
    const camAfterDrag = await evaluate(`window.__THREE_CAMERA__.position.toArray()`);
    const dragDelta = Math.max(...camBeforeDrag.map((v, i) => Math.abs(v - camAfterDrag[i])));
    assert(dragDelta > 0.1, `Interactive drag should move camera orbit (delta=${dragDelta})`);

    // Test bounded wheel zoom in Interactive mode
    await send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 640, y: 360, deltaX: 0, deltaY: -400 });
    await new Promise((r) => setTimeout(r, 350));

    // Dragging across billboard must NOT open Telemetry Inspector
    const inspectorAfterDrag = await evaluate(`!!document.querySelector('div[role="dialog"][aria-label*="Inspect"]')`);
    assert(!inspectorAfterDrag, 'Dragging across billboard should not trigger click inspector');

    // Click active billboard (move pointer to center then click) -> opens Telemetry Inspector dialog
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 640, y: 360 });
    await new Promise((r) => setTimeout(r, 120));
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: 640, y: 360, button: 'left', clickCount: 1 });
    await new Promise((r) => setTimeout(r, 50));
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 640, y: 360, button: 'left', clickCount: 1 });
    await new Promise((r) => setTimeout(r, 600));
    const inspectorOpen = await evaluate(`!!document.querySelector('div[role="dialog"][aria-label*="Inspect"]')`);
    assert(inspectorOpen, 'Clicking active billboard should open Telemetry Inspector');

    // Press Escape to close inspector
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await new Promise((r) => setTimeout(r, 400));
    const inspectorClosed = await evaluate(`!document.querySelector('div[role="dialog"][aria-label*="Inspect"]')`);
    assert(inspectorClosed, 'Escape should close Telemetry Inspector');

    // Switch back to Cinematic
    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Cinematic').click()`);
    await new Promise((r) => setTimeout(r, 800));
    results.interactiveMode = { dragDelta: Number(dragDelta.toFixed(2)), inspectorOpen, inspectorClosed };
    results.passed.push('Interactive Mode & Billboard Inspection');

    // ── TEST 4b: Project Showcase Modal & Final Chapter Keyboard Guard ──
    console.log('6b. Testing Section 04 Project Showcase Modal & Section 07 ArrowRight Guard...');
    await evaluate(`document.querySelector('button[aria-label="Jump to Section 04"]').click()`);
    for (let w = 0; w < 30; w++) {
      await new Promise((r) => setTimeout(r, 200));
      if (await evaluate(`!document.querySelector('button[aria-label="Jump to Section 01"]')?.disabled`)) break;
    }
    await new Promise((r) => setTimeout(r, 500));
    const hasCaseStudyBtn = await evaluate(`!!document.querySelector('button[aria-label="Open Project Case Studies"]')`);
    assert(hasCaseStudyBtn, 'Section 04 should display Inspect Project Case Studies button');
    await evaluate(`document.querySelector('button[aria-label="Open Project Case Studies"]').click()`);
    await new Promise((r) => setTimeout(r, 400));

    const showcaseOpen = await evaluate(`!!document.querySelector('div[role="dialog"][aria-label="Engineering Projects Showcase"]')`);
    assert(showcaseOpen, 'Clicking Inspect Project Case Studies should open Engineering Projects Showcase');

    // Switch tab to NexusATS & toggle Workflow Diagram
    await evaluate(`document.querySelectorAll('div[role="tablist"] button[role="tab"]')[1]?.click()`);
    await new Promise((r) => setTimeout(r, 200));
    const tabTitle = await evaluate(`document.querySelector('div[role="dialog"][aria-label="Engineering Projects Showcase"] h3')?.textContent`);
    assert(tabTitle?.includes('NexusATS'), `Expected NexusATS tab title, got: ${tabTitle}`);

    await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Workflow Diagram'))?.click()`);
    await new Promise((r) => setTimeout(r, 200));
    const hasWorkflow = await evaluate(`document.body.innerText.includes('WORKFLOW ARCHITECTURE')`);
    assert(hasWorkflow, 'Workflow Diagram toggle should render architecture pipeline');

    // ArrowRight inside open modal must NOT jump to Section 05 behind modal
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
    await new Promise((r) => setTimeout(r, 200));
    const stillSec04 = await evaluate(`document.querySelector('nav')?.textContent?.includes('04')`);
    assert(stillSec04, 'ArrowRight while Project Showcase Modal is open must not navigate highway behind modal');

    // Escape closes Project Showcase Modal
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
    await new Promise((r) => setTimeout(r, 350));
    const showcaseClosed = await evaluate(`!document.querySelector('div[role="dialog"][aria-label="Engineering Projects Showcase"]')`);
    assert(showcaseClosed, 'Escape should close Project Showcase Modal');

    // Final chapter ArrowRight must NOT unexpectedly exit the highway
    await evaluate(`document.querySelector('button[aria-label="Jump to Section 07"]').click()`);
    for (let w = 0; w < 30; w++) {
      await new Promise((r) => setTimeout(r, 200));
      if (await evaluate(`!document.querySelector('button[aria-label="Jump to Section 01"]')?.disabled`)) break;
    }
    await new Promise((r) => setTimeout(r, 400));
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
    await new Promise((r) => setTimeout(r, 350));
    const stillOnHighwaySec07 = await evaluate(`!!window.__THREE_SCENE__ && document.querySelector('nav')?.textContent?.includes('07')`);
    assert(stillOnHighwaySec07, 'ArrowRight at final chapter must not unexpectedly exit the highway');
    results.passed.push('Project Showcase Modal & Final Chapter Keyboard Guard');

    // ── TEST 5: 21+ Billboard Viewport Combinations Matrix ─────────
    console.log('7. Testing all billboard viewport combinations...');
    for (const vp of [
      { name: 'desktop_1920x1080', w: 1920, h: 1080, mobile: false },
      { name: 'laptop_1366x768', w: 1366, h: 768, mobile: false },
      { name: 'laptop_1280x720', w: 1280, h: 720, mobile: false },
      { name: 'mobile_390x844', w: 390, h: 844, mobile: true },
      { name: 'mobile_375x667', w: 375, h: 667, mobile: true }
    ]) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: vp.w, height: vp.h, deviceScaleFactor: vp.mobile ? 2 : 1, mobile: vp.mobile
      });
      await new Promise((r) => setTimeout(r, 700));
      for (let idx = 0; idx < 7; idx++) {
        await evaluate(`document.querySelectorAll('button[aria-label*="Jump to Section"]')[${idx}].click()`);
        // Wait until transition finishes (jump pip enabled) plus camera damping settle
        // Wait until transition ends AND damped camera has actually converged across rendered WebGL frames
        for (let w = 0; w < 50; w++) {
          await new Promise((r) => setTimeout(r, 200));
          const settled = await evaluate(`!document.querySelector('button[aria-label="Jump to Section 01"]')?.disabled`);
          if (settled) break;
        }
        for (let c = 0; c < 20; c++) {
          const snap1 = await evaluate(`({ pos: window.__THREE_CAMERA__.position.toArray(), f: window.__THREE_RENDERER__?.info?.render?.frame || 0 })`);
          await new Promise((r) => setTimeout(r, 350));
          const snap2 = await evaluate(`({ pos: window.__THREE_CAMERA__.position.toArray(), f: window.__THREE_RENDERER__?.info?.render?.frame || 0 })`);
          const moved = Math.max(...snap1.pos.map((v, i) => Math.abs(v - snap2.pos[i])));
          if (snap2.f > snap1.f + 2 && moved < 0.03) break;
        }
        const proj = await evaluate(`(() => {
          const scene = window.__THREE_SCENE__;
          const cam = window.__THREE_CAMERA__;
          cam.updateMatrixWorld(true);
          cam.updateProjectionMatrix();
          const b = scene.getObjectByName('HighwayMilestoneBillboards').children[${idx}];
          b.updateMatrixWorld(true);
          const m = b.matrixWorld.elements;
          const vi = cam.matrixWorldInverse.elements;
          const pm = cam.projectionMatrix.elements;
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, allInFront = true;
          for (const [cx, cy, cz] of [[-9, 5.0625, 0.02], [9, 5.0625, 0.02], [-9, -5.0625, 0.02], [9, -5.0625, 0.02]]) {
            const wx = m[0]*cx + m[4]*cy + m[8]*cz + m[12];
            const wy = m[1]*cx + m[5]*cy + m[9]*cz + m[13];
            const wz = m[2]*cx + m[6]*cy + m[10]*cz + m[14];
            const vx = vi[0]*wx + vi[4]*wy + vi[8]*wz + vi[12];
            const vy = vi[1]*wx + vi[5]*wy + vi[9]*wz + vi[13];
            const vz = vi[2]*wx + vi[6]*wy + vi[10]*wz + vi[14];
            if (vz >= 0) allInFront = false;
            const clx = pm[0]*vx + pm[4]*vy + pm[8]*vz + pm[12];
            const cly = pm[1]*vx + pm[5]*vy + pm[9]*vz + pm[13];
            const clw = pm[3]*vx + pm[7]*vy + pm[11]*vz + pm[15];
            const sx = ((clx / clw) * 0.5 + 0.5) * window.innerWidth;
            const sy = (-(cly / clw) * 0.5 + 0.5) * window.innerHeight;
            minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
            minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
          }
          const hBot = document.querySelector('header').getBoundingClientRect().bottom;
          const nTop = document.querySelector('nav').getBoundingClientRect().top;
          return {
            section: ${idx + 1},
            allInFront,
            clipped: minX < 0 || maxX > window.innerWidth || minY < 0 || maxY > window.innerHeight,
            overlapsHeader: minY < hBot,
            overlapsNav: maxY > nTop,
            widthPct: Number((((maxX - minX) / window.innerWidth) * 100).toFixed(1)),
            heightPct: Number((((maxY - minY) / window.innerHeight) * 100).toFixed(1))
          };
        })()`);
        const minWidthPct = vp.mobile ? 68 : 50;
        assert(proj.allInFront && !proj.clipped && !proj.overlapsHeader && !proj.overlapsNav && proj.widthPct >= minWidthPct,
          `Framing failure at ${vp.name} Sec ${idx + 1}: ${JSON.stringify(proj)}`);
        results.matrix21.push({ viewport: vp.name, ...proj });
      }
    }
    results.passed.push('35-Combination Billboard Visibility Matrix');

    // ── TEST 6: Repeated Round-Trip WebGL Resource Lifecycle ───────
    console.log('8. Testing repeated Highway <-> Homepage resource lifecycle...');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    for (let cycle = 1; cycle <= 3; cycle++) {
      await new Promise((r) => setTimeout(r, 800));
      const mem = await evaluate(`({
        cycle: ${cycle},
        glMemory: window.__THREE_RENDERER__ ? { ...window.__THREE_RENDERER__.info.memory } : null,
        heapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(1)) : null
      })`);
      results.roundTripMemory.push(mem);

      // Return Home & re-enter Highway
      await evaluate(`document.querySelector('button[aria-label="Return to 3D Universe Home"]').click()`);
      await new Promise((r) => setTimeout(r, 600));
      const cleanGlobals = await evaluate(`!window.__THREE_RENDERER__ && !window.__THREE_SCENE__`);
      assert(cleanGlobals, 'Three.js globals should be cleaned up on Highway unmount');

      await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('VIEW JOURNEY')).click()`);
      await new Promise((r) => setTimeout(r, 250));
      await evaluate(`Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Skip Transition')).click()`);
      await new Promise((r) => setTimeout(r, 3200));
    }
    // Note: each fresh WebGL context resets renderer.info.memory counts cleanly; confirm stabilized counts
    const c2Tex = results.roundTripMemory[1].glMemory.textures;
    const c3Tex = results.roundTripMemory[2].glMemory.textures;
    assert(c3Tex <= c2Tex + 1, `Texture count grew unexpectedly across remounts: ${c2Tex} -> ${c3Tex}`);
    results.passed.push('WebGL Resource Disposal & Repeated Mounts');

    assert(results.failedRequests.length === 0, `Failed HTTP requests: ${JSON.stringify(results.failedRequests)}`);
    assert(results.consoleErrors.length === 0, `Console errors detected: ${JSON.stringify(results.consoleErrors)}`);
    results.passed.push('Zero Console Errors & Zero Failed Network Requests');

    if (fs.existsSync(scratchDir)) {
      fs.writeFileSync(path.join(scratchDir, 'regression_suite_report.json'), JSON.stringify(results, null, 2));
    }
    console.log('\n=== REGRESSION SUITE PASSED (' + results.passed.length + ' SUITES) ===');
  } finally {
    try { ws?.close(); } catch {}
    try { edge?.kill(); } catch {}
    if (preview?.pid) {
      try { execSync(`taskkill /PID ${preview.pid} /T /F`, { stdio: 'ignore' }); } catch {}
    }
  }
}

run().catch((err) => {
  console.error('\nREGRESSION SUITE FAILED:', err);
  process.exit(1);
});
