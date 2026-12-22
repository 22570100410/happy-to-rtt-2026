/* ==========================================================================
   4399 Christmas Special v2.0 — Main Interactive Engine
   ========================================================================== */
(function () {
  const DATA = window.STORY_DATA;
  const SFX = window.SoundEngine;

  // ==================== STATE ====================
  const state = {
    unlocked: false,
    currentAct: 0,
    currentScene: 0,
    tarotBroken: false,
    midnightPlayed: false,
    midnightTimers: [],
    openedOrnaments: new Set(),
    finaleUnlocked: false,
    act4Visited: false,
    permanentUpgraded: false,
    wrongCount: 0,
    sliderPct: 54,
    couponsInit: false
  };

  // ==================== HASH HELPER ====================
  function dualHash(input) {
    const str = "chujiu_xmas_2026::" + String(input || "").trim().toLowerCase();
    let h1 = 0x811c9dc5;
    let h2 = 5381;
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 = ((h2 << 5) + h2) ^ c;
    }
    return (h1 >>> 0).toString(16).padStart(8, "0") + ":" + (h2 >>> 0).toString(16).padStart(8, "0");
  }

  // ==================== TOAST ====================
  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  // ==================== BACKGROUND CANVAS (STARS + SNOW + FIREWORKS) ====================
  const bgCanvas = document.getElementById("bg-canvas");
  const bgCtx = bgCanvas.getContext("2d");
  let W = 0, H = 0, DPR = 1;
  const stars = [];
  const flakes = [];
  const sparks = [];

  function resizeBg() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    bgCanvas.width = Math.floor(W * DPR);
    bgCanvas.height = Math.floor(H * DPR);
    bgCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  function initParticles() {
    stars.length = 0;
    flakes.length = 0;
    const starCount = Math.min(75, Math.floor((W * H) / 11000));
    for (let i = 0; i < starCount; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H * 0.72,
        r: Math.random() * 1.6 + 0.5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.025
      });
    }
    const flakeCount = Math.min(68, Math.floor(W / 7));
    for (let i = 0; i < flakeCount; i++) {
      flakes.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: Math.random() * 2.8 + 1.0,
        vy: Math.random() * 0.85 + 0.35,
        vx: (Math.random() - 0.5) * 0.45,
        sway: Math.random() * Math.PI * 2,
        alpha: Math.random() * 0.55 + 0.25
      });
    }
  }

  function launchFirework(cx, cy) {
    const x = cx != null ? cx : W * (0.18 + Math.random() * 0.64);
    const y = cy != null ? cy : H * (0.14 + Math.random() * 0.36);
    const palettes = [
      ["#ffd670", "#ffae42", "#fff4cc"],
      ["#ff9cb0", "#ff6b8b", "#ffd6e0"],
      ["#7ce8c2", "#ffe38a", "#ffffff"]
    ];
    const pal = palettes[Math.floor(Math.random() * palettes.length)];
    const count = 42;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
      const spd = 1.6 + Math.random() * 3.8;
      sparks.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 1,
        decay: 0.014 + Math.random() * 0.014,
        r: 1.8 + Math.random() * 2.2,
        color: pal[Math.floor(Math.random() * pal.length)]
      });
    }
  }

  function burstCelebration(rounds = 4) {
    SFX.playFirework();
    for (let i = 0; i < rounds; i++) {
      setTimeout(() => launchFirework(), i * 320);
    }
  }

  function renderBg() {
    bgCtx.clearRect(0, 0, W, H);

    // Stars
    for (const s of stars) {
      s.phase += s.speed;
      const a = 0.22 + 0.68 * (0.5 + 0.5 * Math.sin(s.phase));
      bgCtx.fillStyle = `rgba(255, 240, 200, ${a.toFixed(3)})`;
      bgCtx.beginPath();
      bgCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      bgCtx.fill();
    }

    // Snowflakes
    for (const f of flakes) {
      f.sway += 0.015;
      f.y += f.vy;
      f.x += f.vx + Math.sin(f.sway) * 0.32;
      if (f.y > H + 8) {
        f.y = -8;
        f.x = Math.random() * W;
      }
      if (f.x > W + 8) f.x = -8;
      if (f.x < -8) f.x = W + 8;

      bgCtx.fillStyle = `rgba(245, 250, 255, ${f.alpha.toFixed(3)})`;
      bgCtx.beginPath();
      bgCtx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      bgCtx.fill();
    }

    // Firework Sparks
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.045;
      p.vx *= 0.985;
      p.life -= p.decay;
      if (p.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      bgCtx.save();
      bgCtx.globalAlpha = Math.max(0, p.life);
      bgCtx.fillStyle = p.color;
      bgCtx.shadowBlur = 10;
      bgCtx.shadowColor = p.color;
      bgCtx.beginPath();
      bgCtx.arc(p.x, p.y, p.r * p.life + 0.6, 0, Math.PI * 2);
      bgCtx.fill();
      bgCtx.restore();
    }

    requestAnimationFrame(renderBg);
  }

  resizeBg();
  initParticles();
  window.addEventListener("resize", () => {
    resizeBg();
    initParticles();
  });
  requestAnimationFrame(renderBg);

  // ==================== BESPOKE 2026 REMASTERED CHRISTMAS FROG & PUPPY SVG ====================
  function renderRemasterFrogSVG() {
    return `
      <svg viewBox="0 0 640 360" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="2026圣诞代码重制版小青蛙与小狗">
        <defs>
          <linearGradient id="sky26" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#131f3f"/>
            <stop offset="55%" stop-color="#222a50"/>
            <stop offset="100%" stop-color="#3a2946"/>
          </linearGradient>
          <radialGradient id="warmLamp" cx="50%" cy="55%" r="52%">
            <stop offset="0%" stop-color="#ffd67a" stop-opacity="0.34"/>
            <stop offset="100%" stop-color="#ffd67a" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="frogGreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#9fe680"/>
            <stop offset="65%" stop-color="#6cc768"/>
            <stop offset="100%" stop-color="#4ba657"/>
          </linearGradient>
          <linearGradient id="frogBelly" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fff8de"/>
            <stop offset="100%" stop-color="#f3e2b3"/>
          </linearGradient>
          <linearGradient id="scarfRed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f05a68"/>
            <stop offset="100%" stop-color="#b8293b"/>
          </linearGradient>
          <linearGradient id="dogFur" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fff5e0"/>
            <stop offset="100%" stop-color="#e8cca0"/>
          </linearGradient>
          <filter id="softGlow26" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="b"/>
            <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
          </filter>
        </defs>

        <!-- Cozy twilight winter backdrop -->
        <rect width="640" height="360" fill="url(#sky26)"/>
        <ellipse cx="320" cy="210" rx="280" ry="170" fill="url(#warmLamp)"/>

        <!-- Subtle nostalgic floating pink-gold heart bokeh (wink to 2024 pink hearts!) -->
        <g opacity="0.28" fill="#ffb3c6">
          <path d="M72 64 C72 56 60 56 60 64 C60 72 72 78 72 82 C72 78 84 72 84 64 C84 56 72 56 72 64 Z" class="svg-twinkle"/>
          <path d="M168 48 C168 42 159 42 159 48 C159 54 168 58 168 61 C168 58 177 54 177 48 C177 42 168 42 168 48 Z" class="svg-twinkle" style="animation-delay:0.5s"/>
          <path d="M554 68 C554 60 542 60 542 68 C542 76 554 82 554 86 C554 82 566 76 566 68 C566 60 554 60 554 68 Z" class="svg-twinkle" style="animation-delay:1.1s"/>
          <path d="M448 52 C448 46 439 46 439 52 C439 58 448 62 448 65 C448 62 457 58 457 52 C457 46 448 46 448 52 Z" class="svg-twinkle" style="animation-delay:0.8s"/>
        </g>

        <!-- Fairy light bokeh string along top -->
        <path d="M0 32 Q160 66 320 26 Q480 62 640 24" fill="none" stroke="#ffe39a" stroke-width="1.5" opacity="0.45"/>
        <g filter="url(#softGlow26)">
          <circle cx="64" cy="42" r="5" fill="#ffd670" class="svg-twinkle"/>
          <circle cx="148" cy="48" r="4.5" fill="#ff9cb0" class="svg-twinkle" style="animation-delay:0.4s"/>
          <circle cx="242" cy="39" r="5" fill="#8ef6d0" class="svg-twinkle" style="animation-delay:0.9s"/>
          <circle cx="352" cy="33" r="5" fill="#ffd670" class="svg-twinkle" style="animation-delay:0.2s"/>
          <circle cx="468" cy="46" r="4.5" fill="#ff9cb0" class="svg-twinkle" style="animation-delay:0.7s"/>
          <circle cx="574" cy="34" r="5" fill="#ffd670" class="svg-twinkle" style="animation-delay:1.2s"/>
        </g>

        <!-- Snowy ground + tiny pine silhouettes -->
        <path d="M0 295 Q160 272 340 292 Q500 308 640 282 L640 360 L0 360 Z" fill="#e9f2ff" opacity="0.92"/>
        <path d="M0 318 Q220 296 420 315 Q540 326 640 306 L640 360 L0 360 Z" fill="#ffffff"/>
        <polygon points="36,288 64,220 92,288" fill="#1e5c45" opacity="0.85"/>
        <polygon points="564,284 596,204 628,284" fill="#1b523e" opacity="0.85"/>

        <!-- Ground shadows -->
        <ellipse cx="256" cy="316" rx="95" ry="16" fill="#9fb2d1" opacity="0.42"/>
        <ellipse cx="486" cy="314" rx="58" ry="12" fill="#9fb2d1" opacity="0.38"/>

        <!-- ===== 2026 REMASTERED ADORABLE CHRISTMAS FROG (aligned with 2024 frog!) ===== -->
        <g class="svg-frog-body">
          <!-- Cute little feet -->
          <ellipse cx="204" cy="306" rx="28" ry="14" fill="#5ab75d"/>
          <ellipse cx="308" cy="306" rx="28" ry="14" fill="#5ab75d"/>

          <!-- Plump body -->
          <ellipse cx="256" cy="240" rx="88" ry="74" fill="url(#frogGreen)"/>
          <!-- Soft warm cream belly -->
          <ellipse cx="256" cy="256" rx="60" ry="48" fill="url(#frogBelly)"/>

          <!-- Left resting round paw -->
          <ellipse cx="176" cy="238" rx="22" ry="16" transform="rotate(-22 176 238)" fill="#7ed472"/>

          <!-- Right WAVING PAW holding a glowing golden star (playful callback to "手"!) -->
          <g class="svg-frog-arm">
            <path d="M326 226 Q368 206 384 188" fill="none" stroke="#78d16e" stroke-width="24" stroke-linecap="round"/>
            <circle cx="386" cy="186" r="15" fill="#89dc7c"/>
            <!-- Glowing Christmas Star in paw -->
            <g filter="url(#softGlow26)">
              <polygon points="392,150 398,166 415,166 401,176 406,192 392,182 378,192 383,176 369,166 386,166" fill="#ffe173"/>
            </g>
            <!-- Cheeky little floating badge winking at 2024 "手" -->
            <g transform="translate(358, 224)">
              <rect x="0" y="0" width="44" height="20" rx="10" fill="rgba(18,28,52,0.8)" stroke="#ffd670" stroke-width="1"/>
              <text x="22" y="14" text-anchor="middle" fill="#ffe38a" font-size="11" font-weight="700" font-family="PingFang SC, Microsoft YaHei, sans-serif">手 ✨</text>
            </g>
          </g>

          <!-- Cute frog eye bumps -->
          <circle cx="215" cy="170" r="29" fill="#8ae078"/>
          <circle cx="297" cy="170" r="29" fill="#8ae078"/>

          <!-- Sparkling blinking eyes -->
          <g class="svg-frog-eye-l">
            <circle cx="215" cy="172" r="18" fill="#ffffff"/>
            <circle cx="218" cy="173" r="12" fill="#231c24"/>
            <circle cx="222" cy="168" r="4.5" fill="#ffffff"/>
            <circle cx="213" cy="178" r="2.2" fill="#ffffff"/>
          </g>
          <g class="svg-frog-eye-r">
            <circle cx="297" cy="172" r="18" fill="#ffffff"/>
            <circle cx="294" cy="173" r="12" fill="#231c24"/>
            <circle cx="298" cy="168" r="4.5" fill="#ffffff"/>
            <circle cx="289" cy="178" r="2.2" fill="#ffffff"/>
          </g>

          <!-- Rosy cheeks & gentle happy smile -->
          <ellipse cx="192" cy="204" rx="13" ry="7.5" fill="#ff8ea4" opacity="0.65"/>
          <ellipse cx="320" cy="204" rx="13" ry="7.5" fill="#ff8ea4" opacity="0.65"/>
          <path d="M222 204 Q256 226 290 204" fill="none" stroke="#2c5933" stroke-width="4.2" stroke-linecap="round"/>

          <!-- Cozy hand-knitted red Christmas scarf -->
          <path d="M180 226 Q256 252 332 226 Q336 244 328 250 Q256 274 184 250 Q176 244 180 226 Z" fill="url(#scarfRed)"/>
          <path d="M292 244 L314 294 L288 298 L272 250 Z" fill="#cf3547"/>
          <line x1="205" y1="242" x2="215" y2="256" stroke="#ffd670" stroke-width="2" opacity="0.7"/>
          <line x1="248" y1="248" x2="256" y2="262" stroke="#ffd670" stroke-width="2" opacity="0.7"/>
          <line x1="292" y1="242" x2="284" y2="256" stroke="#ffd670" stroke-width="2" opacity="0.7"/>

          <!-- Fluffy Santa Hat tilted playfully -->
          <path d="M206 152 Q246 96 312 128 Q304 146 296 154 Z" fill="url(#scarfRed)"/>
          <rect x="200" y="146" width="106" height="17" rx="8.5" fill="#fffaf2"/>
          <circle cx="318" cy="126" r="12" fill="#fffaf2"/>
        </g>

        <!-- ===== FLUFFY SMILING PUPPY PLUSH ("狗崽子") BESIDE THE FROG ===== -->
        <g class="svg-dog-body">
          <!-- Floppy ears -->
          <ellipse cx="442" cy="244" rx="15" ry="28" transform="rotate(18 442 244)" fill="#cfa572"/>
          <ellipse cx="526" cy="244" rx="15" ry="28" transform="rotate(-18 526 244)" fill="#cfa572"/>
          <!-- Puppy body -->
          <ellipse cx="484" cy="284" rx="44" ry="34" fill="url(#dogFur)"/>
          <!-- Puppy head -->
          <circle cx="484" cy="236" r="38" fill="url(#dogFur)"/>
          <!-- Cute eyes -->
          <circle cx="468" cy="232" r="5" fill="#2c1d18"/>
          <circle cx="470" cy="230" r="1.8" fill="#fff"/>
          <circle cx="500" cy="232" r="5" fill="#2c1d18"/>
          <circle cx="502" cy="230" r="1.8" fill="#fff"/>
          <!-- Pink cheeks + little nose + smile -->
          <ellipse cx="457" cy="244" rx="7" ry="4" fill="#ff9cb0" opacity="0.6"/>
          <ellipse cx="511" cy="244" rx="7" ry="4" fill="#ff9cb0" opacity="0.6"/>
          <ellipse cx="484" cy="240" rx="6" ry="4.2" fill="#4a2e25"/>
          <path d="M475 248 Q484 256 493 248" fill="none" stroke="#4a2e25" stroke-width="2.6" stroke-linecap="round"/>
          <!-- Matching mini green-gold scarf -->
          <path d="M448 265 Q484 280 520 265 L517 278 Q484 292 451 278 Z" fill="#2f916a"/>
          <rect x="492" y="274" width="12" height="24" rx="4" fill="#257857"/>
        </g>

        <!-- Gentle snowflakes inside illustration -->
        <g fill="#ffffff" opacity="0.82">
          <circle cx="96" cy="112" r="2.8"/>
          <circle cx="142" cy="186" r="2"/>
          <circle cx="386" cy="108" r="2.6"/>
          <circle cx="510" cy="128" r="3"/>
          <circle cx="596" cy="166" r="2.2"/>
          <circle cx="422" cy="248" r="1.8"/>
        </g>
      </svg>
    `;
  }

  // ==================== MINI POLAROID ILLUSTRATIONS ====================
  function renderPolaroidArt(artType) {
    if (artType === "fever") {
      return `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="gF" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#192344"/><stop offset="100%" stop-color="#3c2649"/></linearGradient></defs>
        <rect width="320" height="200" fill="url(#gF)"/>
        <circle cx="255" cy="48" r="22" fill="#ffe494" opacity="0.9"/>
        <circle cx="264" cy="42" r="20" fill="#222346"/>
        <g stroke="#ffd670" fill="none" stroke-width="4" stroke-linecap="round">
          <path d="M110 112 A50 50 0 0 1 210 112"/>
          <rect x="96" y="106" width="18" height="36" rx="9" fill="#ff9cb0" stroke="none"/>
          <rect x="206" y="106" width="18" height="36" rx="9" fill="#ff9cb0" stroke="none"/>
        </g>
        <path d="M126 122 L140 122 L147 104 L156 138 L166 112 L174 122 L194 122" fill="none" stroke="#7ce8c2" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        <text x="160" y="174" text-anchor="middle" fill="#ffe8b0" font-size="13" font-family="Consolas, monospace">VOICE CALL · 12:00:00</text>
      </svg>`;
    }
    if (artType === "polaroid") {
      return `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="gP" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3c2238"/><stop offset="100%" stop-color="#1d2c4a"/></linearGradient></defs>
        <rect width="320" height="200" fill="url(#gP)"/>
        <!-- Retro Polaroid Camera -->
        <rect x="64" y="54" width="106" height="92" rx="16" fill="#fff7ea"/>
        <rect x="64" y="96" width="106" height="10" fill="#e05263"/>
        <circle cx="117" cy="100" r="24" fill="#2c2430"/>
        <circle cx="117" cy="100" r="14" fill="#4f6d9a"/>
        <circle cx="112" cy="95" r="4" fill="#fff"/>
        <rect x="142" y="64" width="16" height="10" rx="3" fill="#ffd670"/>
        <!-- Two Handwritten Letters -->
        <g transform="rotate(8 232 105)">
          <rect x="188" y="68" width="84" height="58" rx="6" fill="#fff4dc" stroke="#d9a574" stroke-width="2"/>
          <path d="M188 70 L230 102 L272 70" fill="none" stroke="#d9a574" stroke-width="2"/>
          <circle cx="230" cy="100" r="8" fill="#d94854"/>
        </g>
        <text x="160" y="178" text-anchor="middle" fill="#ffd670" font-size="13" font-family="PingFang SC, Microsoft YaHei, sans-serif">HAPPY 18TH BIRTHDAY ✨</text>
      </svg>`;
    }
    if (artType === "wenzhou") {
      return `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="gW" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#12213d"/><stop offset="100%" stop-color="#332245"/></linearGradient></defs>
        <rect width="320" height="200" fill="url(#gW)"/>
        <!-- Train ticket card -->
        <rect x="44" y="42" width="232" height="92" rx="12" fill="#eef6ff"/>
        <rect x="44" y="42" width="232" height="22" rx="12" fill="#3a7bd5"/>
        <text x="160" y="57" text-anchor="middle" fill="#fff" font-size="11" font-weight="700" font-family="PingFang SC, Microsoft YaHei, sans-serif">🚄 跨越三年的第一次奔现</text>
        <text x="92" y="96" text-anchor="middle" fill="#1d2b44" font-size="18" font-weight="800" font-family="PingFang SC, Microsoft YaHei, sans-serif">上海</text>
        <text x="160" y="95" text-anchor="middle" fill="#e05263" font-size="18" font-weight="800">→ 温州 ←</text>
        <text x="228" y="96" text-anchor="middle" fill="#1d2b44" font-size="18" font-weight="800" font-family="PingFang SC, Microsoft YaHei, sans-serif">莆田</text>
        <text x="160" y="122" text-anchor="middle" fill="#63738e" font-size="11" font-family="Consolas, monospace">2026.12.11 – 12.13 · 🎀 互换小皮筋</text>
        <text x="160" y="172" text-anchor="middle" fill="#ffe194" font-size="13" font-family="PingFang SC, Microsoft YaHei, sans-serif">第一次体验到 19 岁该有的样子</text>
      </svg>`;
    }
    if (artType === "grandma") {
      return `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="gG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3a1c24"/><stop offset="100%" stop-color="#1e2440"/></linearGradient></defs>
        <rect width="320" height="200" fill="url(#gG)"/>
        <!-- Warm lantern -->
        <line x1="88" y1="18" x2="88" y2="52" stroke="#ffd670" stroke-width="2"/>
        <ellipse cx="88" cy="90" rx="34" ry="38" fill="#e04f5f"/>
        <rect x="74" y="48" width="28" height="8" rx="3" fill="#ffd670"/>
        <rect x="74" y="124" width="28" height="8" rx="3" fill="#ffd670"/>
        <text x="88" y="96" text-anchor="middle" fill="#ffe699" font-size="22" font-weight="800" font-family="STKaiti, KaiTi, serif">福</text>
        <!-- Speech Bubbles -->
        <rect x="142" y="46" width="142" height="36" rx="14" fill="#fff6e0"/>
        <text x="213" y="69" text-anchor="middle" fill="#b8293b" font-size="15" font-weight="800" font-family="PingFang SC, Microsoft YaHei, sans-serif">“美美！乖乖！”</text>
        <rect x="156" y="98" width="128" height="34" rx="14" fill="#ffd670"/>
        <text x="220" y="120" text-anchor="middle" fill="#2d1709" font-size="13" font-weight="700" font-family="PingFang SC, Microsoft YaHei, sans-serif">清泉：乐子翻译在线</text>
        <text x="160" y="174" text-anchor="middle" fill="#ffd6e0" font-size="12.5" font-family="PingFang SC, Microsoft YaHei, sans-serif">全员男丁大家庭的掌上明珠 ✨</text>
      </svg>`;
    }
    return `<svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="gA" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1b2c4c"/><stop offset="100%" stop-color="#2c1d3e"/></linearGradient></defs>
      <rect width="320" height="200" fill="url(#gA)"/>
      <rect x="86" y="44" width="148" height="74" rx="18" fill="#ff8c24"/>
      <text x="160" y="92" text-anchor="middle" fill="#fff" font-size="38" font-weight="900" font-family="Consolas, monospace">4399</text>
      <text x="160" y="156" text-anchor="middle" fill="#ffe28a" font-size="14" font-weight="700" font-family="PingFang SC, Microsoft YaHei, sans-serif">✨ 啾啾专属私房彩蛋袋 ✨</text>
    </svg>`;
  }

  // ==================== NAVIGATION & ACT SWITCHING ====================
  const navAct1Btn = document.getElementById("nav-act1-btn");
  const navAct2Btn = document.getElementById("nav-act2-btn");
  const navAct3Btn = document.getElementById("nav-act3-btn");

  function switchAct(actNum) {
    state.currentAct = actNum;
    [0, 1, 2, 3, 4].forEach((n) => {
      const el = document.getElementById(`act-${n}`);
      if (el) el.classList.toggle("active", n === actNum);
    });

    if (state.unlocked) {
      navAct1Btn.classList.remove("hidden");
      navAct2Btn.classList.remove("hidden");
      navAct3Btn.classList.toggle("hidden", !state.finaleUnlocked);
      navAct1Btn.classList.toggle("active-tab", actNum === 1);
      navAct2Btn.classList.toggle("active-tab", actNum === 2);
      navAct3Btn.classList.toggle("active-tab", actNum === 3 || actNum === 4);
    }

    window.scrollTo({ top: 0, behavior: "smooth" });

    if (actNum === 1) {
      showScene(state.currentScene);
    }
    if (actNum === 3) {
      if (!state.couponsInit) {
        initScratchCoupons();
        state.couponsInit = true;
      }
      burstCelebration(3);
    }
    if (actNum === 4) {
      state.act4Visited = true;
      animateHotfixDiff();
    }
  }

  // ==================== MUSIC BUTTON (DEFAULT ON) ====================
  const musicToggle = document.getElementById("music-toggle");
  const musicIcon = document.getElementById("music-icon");
  let userMuted = false;

  function syncMusicIcon(isPlaying) {
    musicIcon.textContent = isPlaying ? "🎵" : "🔇";
  }

  function tryAutoStartMusic() {
    if (userMuted) return;
    SFX.startMusic();
    syncMusicIcon(true);
  }

  // Attempt immediate start + WeChat bridge + first user touch/click/key anywhere
  tryAutoStartMusic();
  document.addEventListener("WeixinJSBridgeReady", tryAutoStartMusic, false);
  ["pointerdown", "touchstart", "keydown", "click"].forEach((evt) => {
    window.addEventListener(
      evt,
      (e) => {
        if (userMuted) return;
        if (e.target && e.target.closest && e.target.closest("#music-toggle")) return;
        tryAutoStartMusic();
      },
      { capture: true, passive: true }
    );
  });

  musicToggle.addEventListener("click", () => {
    const on = SFX.toggleMusic();
    userMuted = !on;
    syncMusicIcon(on);
    showToast(on ? "🎵 圣诞八音盒已开启" : "🔇 已静音");
  });

  // ==================== ACT 0: PASSCODE GATE ====================
  const passcodeForm = document.getElementById("passcode-form");
  const passcodeInput = document.getElementById("passcode-input");
  const passcodeFeedback = document.getElementById("passcode-feedback");

  passcodeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const val = passcodeInput.value.trim();
    if (!val) {
      passcodeFeedback.textContent = "先输入暗号再进门呀小公主 🐸";
      passcodeInput.focus();
      return;
    }
    const hashed = dualHash(val);
    if (DATA.passcodeHashes.includes(hashed)) {
      state.unlocked = true;
      passcodeFeedback.classList.add("ok");
      passcodeFeedback.textContent = "✨ 暗号正确！欢迎光临啾啾的 2026 圣诞夜~";
      SFX.playUnlockChime();
      if (!userMuted) {
        SFX.startMusic();
        syncMusicIcon(true);
      }
      burstCelebration(2);
      setTimeout(() => {
        state.currentScene = 0;
        switchAct(1);
      }, 650);
    } else {
      const hint = DATA.wrongHints[state.wrongCount % DATA.wrongHints.length];
      state.wrongCount++;
      passcodeFeedback.classList.remove("ok");
      passcodeFeedback.textContent = hint;
      passcodeForm.classList.remove("shake");
      void passcodeForm.offsetWidth;
      passcodeForm.classList.add("shake");
    }
  });

  // ==================== ACT 1: SCENES ====================
  const stepDots = Array.from(document.querySelectorAll(".step-dot"));
  const sceneCounter = document.getElementById("scene-counter");

  function showScene(idx) {
    state.currentScene = idx;
    [0, 1, 2, 3].forEach((n) => {
      const card = document.getElementById(`scene-${n}`);
      if (card) card.classList.toggle("active", n === idx);
    });
    stepDots.forEach((dot, i) => {
      dot.classList.toggle("active", i === idx);
      dot.classList.toggle("done", i < idx);
    });
    sceneCounter.textContent = `0${idx + 1} / 04`;
    window.scrollTo({ top: 0, behavior: "smooth" });

    if (idx === 1) animateOriginTimeline();
    if (idx === 3) startMidnightSequence();
  }

  stepDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      SFX.playSparkle();
      showScene(Number(dot.dataset.scene));
    });
  });

  document.querySelectorAll(".next-scene-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      SFX.playSparkle();
      showScene(Number(btn.dataset.next));
    });
  });

  document.querySelectorAll(".prev-scene-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      showScene(Number(btn.dataset.prev));
    });
  });

  // --- Scene 1-0: Frog Remaster Mount & Drag Comparison Slider ---
  document.getElementById("remaster-frog-mount").innerHTML = renderRemasterFrogSVG();
  const compareStage = document.getElementById("compare-stage");
  const compareBefore = document.getElementById("compare-before");
  const compareDivider = document.getElementById("compare-divider");
  const quickUpgradeBtn = document.getElementById("quick-upgrade-btn");

  function setSliderPct(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    state.sliderPct = clamped;
    compareBefore.style.clipPath = `inset(0 ${100 - clamped}% 0 0)`;
    compareDivider.style.left = `${clamped}%`;
    compareDivider.setAttribute("aria-valuenow", String(Math.round(clamped)));
    compareDivider.classList.toggle("edge-hidden", clamped <= 1 || clamped >= 99);
  }
  setSliderPct(54);

  let draggingSlider = false;
  function updateSliderFromClientX(clientX) {
    const rect = compareStage.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPct(pct);
  }

  compareStage.addEventListener("pointerdown", (e) => {
    draggingSlider = true;
    compareStage.setPointerCapture(e.pointerId);
    updateSliderFromClientX(e.clientX);
  });
  compareStage.addEventListener("pointermove", (e) => {
    if (!draggingSlider) return;
    updateSliderFromClientX(e.clientX);
  });
  compareStage.addEventListener("pointerup", () => { draggingSlider = false; });
  compareStage.addEventListener("pointercancel", () => { draggingSlider = false; });

  quickUpgradeBtn.addEventListener("click", () => {
    const target = state.sliderPct > 25 ? 0 : 54;
    const start = state.sliderPct;
    const dur = 680;
    const t0 = performance.now();
    SFX.playSparkle();
    function step(now) {
      const k = Math.min(1, (now - t0) / dur);
      const ease = 1 - Math.pow(1 - k, 3);
      setSliderPct(start + (target - start) * ease);
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    quickUpgradeBtn.textContent = target === 0 ? "↺ 再看一眼 2024 丑青蛙" : "✨ 一键切换 2026 重制版";
  });

  // --- Scene 1-1: 2024 Origin Timeline ---
  const originMount = document.getElementById("origin-timeline");
  originMount.innerHTML = DATA.originItems
    .map(
      (item) => `
      <div class="origin-item">
        <div class="origin-icon">${item.icon}</div>
        <div class="origin-content">
          <h4>${item.title}</h4>
          <p>${item.desc}</p>
        </div>
      </div>`
    )
    .join("");

  function animateOriginTimeline() {
    const items = originMount.querySelectorAll(".origin-item");
    items.forEach((el) => el.classList.remove("visible"));
    items.forEach((el, i) => {
      setTimeout(() => el.classList.add("visible"), 120 + i * 190);
    });
  }

  // --- Scene 1-2: Tarot Shatter Canvas ---
  const tarotCard = document.getElementById("tarot-card");
  const tarotReveal = document.getElementById("tarot-reveal");
  const shatterCanvas = document.getElementById("tarot-shatter-canvas");
  const sCtx = shatterCanvas.getContext("2d");

  function shatterTarot() {
    if (state.tarotBroken) return;
    state.tarotBroken = true;
    SFX.playShatter();
    tarotCard.classList.add("shattering");

    const rect = shatterCanvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    shatterCanvas.width = rect.width * dpr;
    shatterCanvas.height = rect.height * dpr;
    sCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const bits = [];
    for (let i = 0; i < 95; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 5.2;
      bits.push({
        x: cx + (Math.random() - 0.5) * 90,
        y: cy + (Math.random() - 0.5) * 140,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        size: 2.5 + Math.random() * 4.5,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 1,
        color: i % 3 === 0 ? "#ff9cb0" : i % 2 === 0 ? "#ffe38a" : "#ffffff"
      });
    }

    function animBits() {
      sCtx.clearRect(0, 0, rect.width, rect.height);
      let alive = false;
      for (const b of bits) {
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.08;
        b.rot += b.vrot;
        b.life -= 0.017;
        if (b.life > 0) {
          alive = true;
          sCtx.save();
          sCtx.globalAlpha = Math.max(0, b.life);
          sCtx.translate(b.x, b.y);
          sCtx.rotate(b.rot);
          sCtx.fillStyle = b.color;
          sCtx.fillRect(-b.size / 2, -b.size / 2, b.size, b.size * 0.7);
          sCtx.restore();
        }
      }
      if (alive) requestAnimationFrame(animBits);
    }
    requestAnimationFrame(animBits);

    setTimeout(() => {
      tarotCard.classList.add("hidden");
      tarotReveal.classList.remove("hidden");
    }, 360);
  }

  tarotCard.addEventListener("click", shatterTarot);

  // --- Scene 1-3: Midnight Crossing Terminal ---
  const clockDate = document.getElementById("clock-date");
  const clockTime = document.getElementById("clock-time");
  const terminalBody = document.getElementById("terminal-body");
  const midnightAfter = document.getElementById("midnight-after");

  function clearMidnightTimers() {
    state.midnightTimers.forEach((t) => clearTimeout(t));
    state.midnightTimers = [];
  }

  function scheduleM(fn, delay) {
    state.midnightTimers.push(setTimeout(fn, delay));
  }

  function typeTextInto(el, text, speed, done) {
    let i = 0;
    function tick() {
      if (i <= text.length) {
        el.textContent = text.slice(0, i);
        if (i > 0 && i % 2 === 0) SFX.playTypeTick();
        i++;
        scheduleM(tick, speed);
      } else if (done) {
        done();
      }
    }
    tick();
  }

  function startMidnightSequence() {
    clearMidnightTimers();
    clockDate.textContent = "2026-10-31";
    clockTime.textContent = "23:59:14";
    clockTime.classList.remove("crossed");
    terminalBody.innerHTML = "";
    midnightAfter.classList.add("hidden");

    const line1 = document.createElement("div");
    line1.className = "term-line";
    line1.innerHTML = `<span class="term-ts">[2026-10-31 23:59:14] 清泉:</span><span class="term-msg-r"></span>`;
    terminalBody.appendChild(line1);
    const msg1Span = line1.querySelector(".term-msg-r");

    scheduleM(() => {
      typeTextInto(msg1Span, "“如果我让你来上海找我，你会来吗？”", 68, () => {
        // Animate ticking across midnight
        const ticks = [
          [320, "2026-10-31", "23:59:58", false],
          [850, "2026-10-31", "23:59:59", false],
          [1420, "2026-11-01", "00:00:00", true],
          [2000, "2026-11-01", "00:00:49", true]
        ];
        ticks.forEach(([ms, d, t, crossed]) => {
          scheduleM(() => {
            clockDate.textContent = d;
            clockTime.textContent = t;
            if (crossed) {
              clockTime.classList.add("crossed");
              if (t === "00:00:00") {
                const div = document.createElement("div");
                div.className = "term-divider";
                div.textContent = "━━━ 指针跨过零点 · 新的一月开始了 ━━━";
                terminalBody.appendChild(div);
                SFX.playSparkle();
              }
            }
          }, ms);
        });

        scheduleM(() => {
          const line2 = document.createElement("div");
          line2.className = "term-line";
          line2.innerHTML = `<span class="term-ts">[2026-11-01 00:00:49] 啾啾:</span><span class="term-msg-j"></span>`;
          terminalBody.appendChild(line2);
          typeTextInto(line2.querySelector(".term-msg-j"), "“会呀。”", 110, () => {
            launchFirework(W * 0.5, H * 0.3);
            SFX.playUnlockChime();
            scheduleM(() => {
              midnightAfter.classList.remove("hidden");
              state.midnightPlayed = true;
            }, 350);
          });
        }, 2150);
      });
    }, 260);
  }

  document.getElementById("replay-midnight-btn").addEventListener("click", startMidnightSequence);
  document.getElementById("enter-act2-btn").addEventListener("click", () => {
    SFX.playUnlockChime();
    switchAct(2);
  });

  // ==================== ACT 2: CHRISTMAS TREE & POLAROID MODAL ====================
  const ornamentsLayer = document.getElementById("ornaments-layer");
  const litCountEl = document.getElementById("lit-count");
  const treeStarBtn = document.getElementById("tree-star-btn");
  const starTip = document.getElementById("star-tip");
  const goFinaleShortcut = document.getElementById("go-finale-shortcut");

  // Modal Elements
  const modal = document.getElementById("polaroid-modal");
  const modalVisual = document.getElementById("modal-visual");
  const modalDate = document.getElementById("modal-date");
  const modalTag = document.getElementById("modal-tag");
  const modalTitle = document.getElementById("modal-title");
  const modalText = document.getElementById("modal-text");
  const modalExtra = document.getElementById("modal-extra");
  const modalConfirmBtn = document.getElementById("modal-confirm-btn");

  function renderOrnaments() {
    ornamentsLayer.innerHTML = DATA.ornaments
      .map(
        (o) => `
        <button
          type="button"
          class="ornament-btn"
          id="orn-${o.id}"
          style="left:${o.x}%; top:${o.y}%; --orn-color:${o.color};"
          data-id="${o.id}"
          aria-label="${o.title}"
        >
          <span class="orn-emoji">${o.emoji}</span>
          <span class="orn-label">${o.shortLabel}</span>
        </button>`
      )
      .join("");

    ornamentsLayer.querySelectorAll(".ornament-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const orn = DATA.ornaments.find((item) => item.id === btn.dataset.id);
        if (orn) openOrnamentModal(orn);
      });
    });
  }
  renderOrnaments();

  function updateTreeProgress() {
    const count = state.openedOrnaments.size;
    litCountEl.textContent = String(count);

    // Light garlands progressively
    for (let i = 0; i < 5; i++) {
      const g = document.getElementById(`garland-${i}`);
      if (g) g.classList.toggle("lit", i < count);
    }

    if (count >= DATA.ornaments.length) {
      state.finaleUnlocked = true;
      treeStarBtn.classList.remove("locked");
      treeStarBtn.classList.add("unlocked");
      starTip.textContent = "✨ 5/5 集齐！点击点亮圣诞星 ✨";
      goFinaleShortcut.classList.remove("hidden");
      navAct3Btn.classList.remove("hidden");
    }
  }

  function openOrnamentModal(orn) {
    SFX.playSparkle();
    const isNew = !state.openedOrnaments.has(orn.id);
    state.openedOrnaments.add(orn.id);
    const btn = document.getElementById(`orn-${orn.id}`);
    if (btn) btn.classList.add("opened");
    updateTreeProgress();

    modalVisual.innerHTML = renderPolaroidArt(orn.artType);
    modalDate.textContent = orn.date;
    modalTag.textContent = orn.tag;
    modalTitle.textContent = orn.title;
    modalText.innerHTML = orn.text;
    modalExtra.innerHTML = "";
    modalConfirmBtn.textContent =
      state.openedOrnaments.size >= 5 ? "5/5 集齐啦！去点亮树顶星 ✨" : "收进回忆里 ✨";

    if (orn.stickers) {
      const wall = document.createElement("div");
      wall.className = "sticker-wall";
      orn.stickers.forEach((st) => {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "sticker-chip";
        chip.innerHTML = `
          <div class="sticker-chip-title"><span>${st.title}</span><span>点开 👇</span></div>
          <div class="sticker-chip-body hidden">${st.body}</div>
        `;
        chip.addEventListener("click", () => {
          SFX.playSparkle();
          chip.classList.add("revealed");
          chip.querySelector(".sticker-chip-body").classList.remove("hidden");
          chip.querySelector(".sticker-chip-title span:last-child").textContent = "已解锁 ✨";
        });
        wall.appendChild(chip);
      });
      modalExtra.appendChild(wall);
    }

    modal.classList.remove("hidden");
    if (isNew && state.openedOrnaments.size === 5) {
      setTimeout(() => {
        launchFirework(W * 0.5, H * 0.2);
        showToast("🌟 5 份回忆全亮啦！树顶圣诞星已解锁！");
      }, 280);
    }
  }

  // Compare 2024 paper Christmas tree callback
  document.getElementById("compare-2024-tree-btn").addEventListener("click", () => {
    SFX.playSparkle();
    modalVisual.innerHTML = `<img src="assets/tree_2024_ppt.png" alt="2024年1月3日PPT第三页文字圣诞树" />`;
    modalDate.textContent = "2024.01.03 · 黑历史彩蛋";
    modalTag.textContent = "PPT 1.0 纸片树";
    modalTitle.textContent = "当年用粉字拼出来的“圣诞树”";
    modalText.innerHTML =
      "当年你在第二页听我嘴硬说“圣诞树不是我做不出来”，结果第三页就给你用红字拼了这么一棵 哈哈。<br/><br/>今年这棵会发光、还能拆盲盒的 2.0 版，算不算完美交差啦？";
    modalExtra.innerHTML = "";
    modalConfirmBtn.textContent = "哈哈哈哈哈收好了 🎄";
    modal.classList.remove("hidden");
  });

  function closeModal() {
    modal.classList.add("hidden");
  }
  document.getElementById("modal-close").addEventListener("click", closeModal);
  modalConfirmBtn.addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });

  // Tree-top star click
  treeStarBtn.addEventListener("click", () => {
    if (!state.finaleUnlocked) {
      const left = DATA.ornaments.length - state.openedOrnaments.size;
      showToast(`还差 ${left} 个圣诞树挂件没点亮哦，全点开就能解锁大彩蛋 ✨`);
      return;
    }
    switchAct(3);
  });

  goFinaleShortcut.addEventListener("click", () => switchAct(3));

  // ==================== ACT 3: LETTER, SCRATCH COUPONS, COUNTDOWN ====================
  // Render Letter
  const letterBody = document.getElementById("letter-body");
  letterBody.innerHTML = DATA.letterParagraphs
    .map((p) => `<p class="${p.type === "quote" ? "letter-quote-call" : ""}">${p.text}</p>`)
    .join("");

  // Render Scratch-Off Coupons
  const couponsGrid = document.getElementById("coupons-grid");
  const scratchControllers = [];

  function initScratchCoupons() {
    couponsGrid.innerHTML = "";
    scratchControllers.length = 0;

    DATA.coupons.forEach((cp, idx) => {
      const card = document.createElement("div");
      card.className = "coupon-card";
      card.innerHTML = `
        <div class="coupon-inner">
          <div class="coupon-icon">${cp.icon}</div>
          <div class="coupon-info">
            <h4>${cp.title}</h4>
            <p>${cp.desc}</p>
            <div class="coupon-valid">${cp.valid}</div>
          </div>
        </div>
        <canvas class="scratch-canvas" aria-label="刮开查看第${idx + 1}张兑换券"></canvas>
      `;
      couponsGrid.appendChild(card);

      const canvas = card.querySelector(".scratch-canvas");
      const ctx = canvas.getContext("2d");
      let cleared = false;
      let scratching = false;
      let strokeSteps = 0;

      function paintFoil() {
        const w = card.clientWidth || 340;
        const h = card.clientHeight || 114;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const grad = ctx.createLinearGradient(0, 0, w, h);
        grad.addColorStop(0, "#f5cc6c");
        grad.addColorStop(0.5, "#d89c3b");
        grad.addColorStop(1, "#f2c66d");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Subtle festive foil sparkles
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        for (let i = 0; i < 24; i++) {
          ctx.beginPath();
          ctx.arc((i * 47) % w, (i * 29) % h, 2 + (i % 3), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = "rgba(255,255,255,0.45)";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.setLineDash([]);

        ctx.fillStyle = "#5b320a";
        ctx.font = "bold 14px PingFang SC, Microsoft YaHei, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`✨ 用手指刮开 · 第 ${idx + 1} 张元旦特权券 ✨`, w / 2, h / 2);
      }

      paintFoil();

      function revealCard() {
        if (cleared) return;
        cleared = true;
        canvas.classList.add("cleared");
        SFX.playSparkle();
        syncAllRevealedBtn();
      }

      function scratchAt(clientX, clientY) {
        if (cleared) return;
        const rect = canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.arc(x, y, 22, 0, Math.PI * 2);
        ctx.fill();
        strokeSteps++;
        if (strokeSteps % 10 === 0) {
          // Sample alpha coverage
          const sample = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          let transparent = 0;
          const step = 32;
          let total = 0;
          for (let i = 3; i < sample.length; i += 4 * step) {
            total++;
            if (sample[i] < 120) transparent++;
          }
          if (total > 0 && transparent / total > 0.42) {
            revealCard();
          }
        }
      }

      canvas.addEventListener("pointerdown", (e) => {
        scratching = true;
        canvas.setPointerCapture(e.pointerId);
        scratchAt(e.clientX, e.clientY);
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!scratching) return;
        scratchAt(e.clientX, e.clientY);
      });
      canvas.addEventListener("pointerup", () => { scratching = false; });
      canvas.addEventListener("pointercancel", () => { scratching = false; });

      scratchControllers.push({ reveal: revealCard, isCleared: () => cleared });
    });
  }

  const revealAllBtn = document.getElementById("reveal-all-coupons-btn");
  function syncAllRevealedBtn() {
    if (scratchControllers.length > 0 && scratchControllers.every((c) => c.isCleared())) {
      revealAllBtn.textContent = "✅ 3 张元旦特权券已全部解锁";
      revealAllBtn.disabled = true;
      revealAllBtn.style.opacity = "0.72";
    }
  }

  revealAllBtn.addEventListener("click", () => {
    scratchControllers.forEach((c, i) => setTimeout(() => { c.reveal(); syncAllRevealedBtn(); }, i * 160));
    showToast("🎟️ 3 张元旦温州特权券已全部领走啦！");
  });

  // Live Countdown to 2027-01-01 11:55:00+08:00
  const targetMs = new Date(DATA.meetupIso).getTime();
  const cdDays = document.getElementById("cd-days");
  const cdHours = document.getElementById("cd-hours");
  const cdMins = document.getElementById("cd-mins");
  const cdSecs = document.getElementById("cd-secs");
  const cdMeta = document.getElementById("countdown-meta");

  function tickCountdown() {
    const diff = targetMs - Date.now();
    if (diff <= 0) {
      cdDays.textContent = "00";
      cdHours.textContent = "00";
      cdMins.textContent = "00";
      cdSecs.textContent = "00";
      cdMeta.textContent = "🎉 已经见面啦！祝臭青蛙与狗崽子 2027 每一天都甜甜蜜蜜！";
      return;
    }
    const secTotal = Math.floor(diff / 1000);
    const days = Math.floor(secTotal / 86400);
    const hours = Math.floor((secTotal % 86400) / 3600);
    const mins = Math.floor((secTotal % 3600) / 60);
    const secs = secTotal % 60;
    cdDays.textContent = String(days).padStart(2, "0");
    cdHours.textContent = String(hours).padStart(2, "0");
    cdMins.textContent = String(mins).padStart(2, "0");
    cdSecs.textContent = String(secs).padStart(2, "0");
  }
  tickCountdown();
  setInterval(tickCountdown, 1000);

  // Top bar & Finale navigation buttons
  navAct1Btn.addEventListener("click", () => { state.currentScene = 0; switchAct(1); });
  navAct2Btn.addEventListener("click", () => switchAct(2));
  navAct3Btn.addEventListener("click", () => switchAct(3));
  document.getElementById("replay-act1-btn").addEventListener("click", () => {
    state.tarotBroken = false;
    tarotCard.classList.remove("hidden", "shattering");
    tarotReveal.classList.add("hidden");
    state.currentScene = 0;
    switchAct(1);
  });
  document.getElementById("back-to-tree-btn").addEventListener("click", () => switchAct(2));
  document.getElementById("more-fireworks-btn").addEventListener("click", () => burstCelebration(5));

  // ==================== ACT 4: HIDDEN TWIST (12.22 HOTFIX) ====================
  const hotfixDiffBody = document.getElementById("hotfix-diff-body");
  const hotfixLetterBody = document.getElementById("hotfix-letter-body");
  const upgradeActionBox = document.getElementById("upgrade-action-box");
  const permanentZone = document.getElementById("permanent-zone");
  const permBadgesList = document.getElementById("perm-badges-list");

  hotfixDiffBody.innerHTML = DATA.hotfix.diffLines
    .map((ln) => `<div class="diff-line diff-${ln.kind}">${ln.text}</div>`)
    .join("");

  hotfixLetterBody.innerHTML = DATA.hotfix.paragraphs
    .map((txt) => `<p>${txt}</p>`)
    .join("");

  permBadgesList.innerHTML = DATA.hotfix.upgradedBadges
    .map(
      (b) => `
      <div class="perm-badge-card">
        <div class="perm-badge-icon">${b.icon}</div>
        <div class="perm-badge-info">
          <h4>${b.title}</h4>
          <span>${b.tag}</span>
        </div>
      </div>`
    )
    .join("");

  function animateHotfixDiff() {
    const lines = hotfixDiffBody.querySelectorAll(".diff-line");
    lines.forEach((el) => el.classList.remove("visible"));
    lines.forEach((el, idx) => {
      setTimeout(() => {
        el.classList.add("visible");
        if (idx > 0) SFX.playTypeTick();
      }, 160 + idx * 340);
    });
  }

  // Forward Reunion Timer since 2026-11-01 00:00:49+08:00
  const reunionMs = new Date(DATA.reunionIso).getTime();
  const ruDays = document.getElementById("ru-days");
  const ruHours = document.getElementById("ru-hours");
  const ruMins = document.getElementById("ru-mins");
  const ruSecs = document.getElementById("ru-secs");

  function tickReunionTimer() {
    const elapsed = Math.max(0, Date.now() - reunionMs);
    const secTotal = Math.floor(elapsed / 1000);
    const days = Math.floor(secTotal / 86400);
    const hours = Math.floor((secTotal % 86400) / 3600);
    const mins = Math.floor((secTotal % 3600) / 60);
    const secs = secTotal % 60;
    ruDays.textContent = String(days).padStart(2, "0");
    ruHours.textContent = String(hours).padStart(2, "0");
    ruMins.textContent = String(mins).padStart(2, "0");
    ruSecs.textContent = String(secs).padStart(2, "0");
  }
  tickReunionTimer();
  setInterval(tickReunionTimer, 1000);

  document.getElementById("enter-act4-btn").addEventListener("click", () => {
    SFX.playUnlockChime();
    switchAct(4);
  });

  document.getElementById("upgrade-permanent-btn").addEventListener("click", () => {
    state.permanentUpgraded = true;
    upgradeActionBox.classList.add("hidden");
    permanentZone.classList.remove("hidden");
    burstCelebration(5);
    showToast("♾️ 已升级为永久有效！慢一点也没关系，终点都是你 ✨");
    setTimeout(() => {
      permanentZone.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 180);
  });

  document.getElementById("act4-fireworks-btn").addEventListener("click", () => burstCelebration(5));
  document.getElementById("act4-back-letter-btn").addEventListener("click", () => switchAct(3));
  document.getElementById("act4-back-tree-btn").addEventListener("click", () => switchAct(2));
})();
