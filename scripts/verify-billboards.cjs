const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const brainDir = 'C:\\Users\\santh\\.gemini\\antigravity\\brain\\da8f135c-d930-4264-9932-c5eda8c7674d';
const PORT = 9235;

const edge = spawn(edgePath, [
  '--headless=new',
  `--remote-debugging-port=${PORT}`,
  '--disable-gpu',
  '--no-first-run',
  '--no-default-browser-check',
  'http://localhost:5173/?mode=highway&skipIntro=true'
]);

async function run() {
  console.log('Connecting to Edge on port', PORT);
  await new Promise((r) => setTimeout(r, 2500));

  const listRes = await fetch(`http://127.0.0.1:${PORT}/json`);
  const targets = await listRes.json();
  const pageTarget = targets.find((t) => t.url.includes('5173'));
  if (!pageTarget) throw new Error('Target not found: ' + JSON.stringify(targets));

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));

  let id = 1;
  const send = (method, params = {}) =>
    new Promise((res, rej) => {
      const curId = id++;
      const handler = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id === curId) {
          ws.removeEventListener('message', handler);
          if (msg.error) rej(new Error(msg.error.message));
          else res(msg.result);
        }
      };
      ws.addEventListener('message', handler);
      ws.send(JSON.stringify({ id: curId, method, params }));
    });

  const evaluate = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text);
    }
    return res.result ? res.result.value : undefined;
  };

  await send('Page.enable');

  // Set Desktop 1920x1080 Viewport
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false
  });
  console.log('Desktop 1920x1080 viewport set.');

  // Wait for 3D highway stage to be fully initialized
  await new Promise((r) => setTimeout(r, 3000));

  const sectionNames = [
    '01_about_me',
    '02_education',
    '03_skills',
    '04_projects',
    '05_experience',
    '06_security_lab',
    '07_contact'
  ];

  const results = [];

  for (let idx = 0; idx < 7; idx++) {
    console.log(`\nNavigating to Section ${idx + 1} (${sectionNames[idx]})...`);

    // Use in-page click or context method
    await evaluate(`
      (() => {
        const pips = Array.from(document.querySelectorAll('button[aria-label*="Jump to Section"]'));
        if (pips[${idx}]) {
          pips[${idx}].click();
          return true;
        }
        return false;
      })()
    `);

    // Wait for cinematic camera damping to settle into the viewing station
    await new Promise((r) => setTimeout(r, 2200));

    // Capture Scene telemetry
    const sceneInfo = await evaluate(`
      (() => {
        const gl = window.__THREE_RENDERER__;
        const cam = window.__THREE_CAMERA__;
        return {
          rendererCalls: gl ? gl.info.render.calls : null,
          rendererTriangles: gl ? gl.info.render.triangles : null,
          camPos: cam ? [cam.position.x.toFixed(1), cam.position.y.toFixed(1), cam.position.z.toFixed(1)] : null,
          camFov: cam ? cam.fov : null
        };
      })()
    `);

    const filename = `billboard_desktop_sec${(idx + 1).toString().padStart(2, '0')}_${sectionNames[idx]}.png`;
    const shot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(brainDir, filename), Buffer.from(shot.data, 'base64'));

    console.log(`[Captured] ${filename} - Telemetry:`, sceneInfo);
    results.push({ section: idx + 1, name: sectionNames[idx], file: filename, telemetry: sceneInfo });
  }

  // Laptop 1280x720 Verification
  console.log('\nSetting Laptop 1280x720 Viewport...');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 720,
    deviceScaleFactor: 1,
    mobile: false
  });
  await new Promise((r) => setTimeout(r, 1200));

  for (const lIdx of [0, 4, 6]) {
    await evaluate(`
      (() => {
        const pips = Array.from(document.querySelectorAll('button[aria-label*="Jump to Section"]'));
        if (pips[${lIdx}]) pips[${lIdx}].click();
      })()
    `);
    await new Promise((r) => setTimeout(r, 2200));
    const lapShot = await send('Page.captureScreenshot', { format: 'png' });
    const lapFile = `billboard_laptop_sec0${lIdx + 1}.png`;
    fs.writeFileSync(path.join(brainDir, lapFile), Buffer.from(lapShot.data, 'base64'));
    console.log(`[Captured Laptop] ${lapFile}`);
  }

  // Mobile 390x844 Verification
  console.log('\nSetting Mobile 390x844 Viewport...');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 2,
    mobile: true
  });
  await new Promise((r) => setTimeout(r, 1500));

  // Section 1 (KM 1.0) on Mobile
  await evaluate(`
    (() => {
      const pips = Array.from(document.querySelectorAll('button[aria-label*="Jump to Section"]'));
      if (pips[0]) pips[0].click();
    })()
  `);
  await new Promise((r) => setTimeout(r, 2200));
  const mobShot1 = await send('Page.captureScreenshot', { format: 'png' });
  const mobFile1 = 'billboard_mobile_sec01_about_me.png';
  fs.writeFileSync(path.join(brainDir, mobFile1), Buffer.from(mobShot1.data, 'base64'));
  console.log(`[Captured Mobile] ${mobFile1}`);

  // Section 4 (KM 4.0 - Projects) on Mobile
  await evaluate(`
    (() => {
      const pips = Array.from(document.querySelectorAll('button[aria-label*="Jump to Section"]'));
      if (pips[3]) pips[3].click();
    })()
  `);
  await new Promise((r) => setTimeout(r, 2200));
  const mobShot4 = await send('Page.captureScreenshot', { format: 'png' });
  const mobFile4 = 'billboard_mobile_sec04_projects.png';
  fs.writeFileSync(path.join(brainDir, mobFile4), Buffer.from(mobShot4.data, 'base64'));
  console.log(`[Captured Mobile] ${mobFile4}`);

  // Section 7 (KM 7.0 - Contact) on Mobile
  await evaluate(`
    (() => {
      const pips = Array.from(document.querySelectorAll('button[aria-label*="Jump to Section"]'));
      if (pips[6]) pips[6].click();
    })()
  `);
  await new Promise((r) => setTimeout(r, 2200));
  const mobShot7 = await send('Page.captureScreenshot', { format: 'png' });
  const mobFile7 = 'billboard_mobile_sec07_contact.png';
  fs.writeFileSync(path.join(brainDir, mobFile7), Buffer.from(mobShot7.data, 'base64'));
  console.log(`[Captured Mobile] ${mobFile7}`);

  fs.writeFileSync(
    path.join(brainDir, 'billboard_verification_results.json'),
    JSON.stringify(results, null, 2)
  );

  console.log('\n=== ALL BILLBOARD VERIFICATIONS COMPLETED SUCCESSFULLY ===');
  ws.close();
  edge.kill();
}

run().catch((err) => {
  console.error('Audit run error:', err);
  edge.kill();
});
