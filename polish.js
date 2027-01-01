(() => {
  const LOOK_KEY = "wb.polish.look";
  const GUIDE_KEY = "wb.polish.guide";
  const ACES = 4;
  const lookOn = () => {
    try {
      return localStorage.getItem(LOOK_KEY) !== "off";
    } catch {
      return true;
    }
  };

  const boot = document.querySelector("#boot");
  if (boot && !boot.querySelector(".sb-boot-meta")) {
    const meta = document.createElement("div");
    meta.className = "sb-boot-meta";
    meta.textContent = "首次进入需载入模型与贴图，请保持页面打开。";
    boot.append(meta);
  }

  const grade = document.createElement("div");
  grade.id = "sb-grade";
  grade.setAttribute("aria-hidden", "true");
  document.body.append(grade);

  const help = document.createElement("button");
  help.id = "sb-help";
  help.type = "button";
  help.hidden = true;
  help.textContent = "操作提示";
  document.body.append(help);

  const look = document.createElement("button");
  look.id = "sb-look";
  look.type = "button";
  look.hidden = true;
  document.body.append(look);

  const guide = document.createElement("div");
  guide.id = "sb-guide";
  guide.hidden = true;
  guide.innerHTML = `
    <section class="sb-card" role="dialog" aria-labelledby="sb-guide-title" aria-modal="true">
      <h2 id="sb-guide-title">入城须知</h2>
      <p>鹿泉王国已经展开。先记住这几步，就能开始听政、巡城和调兵。</p>
      <ol>
        <li>王座厅里用 WASD 行走，Shift 奔跑，E 与身边的人交谈。</li>
        <li>点「指令」查看常用操作；Tab 进入战略地图，再点部队或地面下令。</li>
        <li>Esc 打开菜单，可保存、设置画质，或导出 JSON 备份。</li>
        <li>左侧可开关电影光影。核显或手机若卡顿，请到设置把画质改为「流畅」。</li>
      </ol>
      <div class="sb-actions">
        <button type="button" class="sb-primary" data-sb="guide-ok">开始治理</button>
      </div>
    </section>`;
  document.body.append(guide);

  const lost = document.createElement("div");
  lost.id = "sb-lost";
  lost.hidden = true;
  lost.innerHTML = `
    <section class="sb-card" role="alertdialog" aria-labelledby="sb-lost-title" aria-modal="true">
      <h2 id="sb-lost-title">画面中断</h2>
      <p>图形上下文已丢失，通常是显卡驱动重置或浏览器回收了 WebGL。进度若已自动保存，重新载入后可继续。</p>
      <div class="sb-actions">
        <button type="button" class="sb-primary" data-sb="reload">重新载入</button>
      </div>
    </section>`;
  document.body.append(lost);

  const syncLookButton = () => {
    look.textContent = lookOn() ? "电影光影 · 开" : "电影光影 · 关";
    look.setAttribute("aria-pressed", lookOn() ? "true" : "false");
  };
  syncLookButton();

  const applyLook = (game) => {
    const view = game?.v;
    const gpu = view?.gpu;
    if (!gpu || !view.scene) return;
    if (lookOn()) {
      gpu.toneMapping = ACES;
      gpu.toneMappingExposure = 1.12;
      view.scene.environmentIntensity = Math.max(view.scene.environmentIntensity || 0, 0.48);
      const shadow = view.light?.shadow;
      if (shadow) {
        shadow.radius = Math.max(shadow.radius || 1, 2.2);
        if ("blurSamples" in shadow) shadow.blurSamples = Math.max(shadow.blurSamples || 0, 8);
      }
    } else {
      gpu.toneMapping = 0;
      gpu.toneMappingExposure = 1;
    }
  };

  const showChrome = (game) => {
    const playing = !!game && !game.modal;
    help.hidden = !playing;
    look.hidden = !playing;
    document.body.classList.toggle("sb-title", !game || game.modal === "title");
    document.body.classList.toggle("sb-modal", !!game?.modal);
  };

  const maybeGuide = (game) => {
    if (!game || game.modal) return;
    try {
      if (localStorage.getItem(GUIDE_KEY) === "seen") return;
    } catch {}
    guide.hidden = false;
  };

  const dismissGuide = () => {
    guide.hidden = true;
    try {
      localStorage.setItem(GUIDE_KEY, "seen");
    } catch {}
  };

  help.addEventListener("click", () => {
    guide.hidden = false;
  });
  look.addEventListener("click", () => {
    try {
      localStorage.setItem(LOOK_KEY, lookOn() ? "off" : "on");
    } catch {}
    syncLookButton();
    if (window.game) applyLook(window.game);
  });
  guide.addEventListener("click", (event) => {
    if (event.target.closest("[data-sb='guide-ok']") || event.target === guide) dismissGuide();
  });
  lost.addEventListener("click", (event) => {
    if (event.target.closest("[data-sb='reload']")) location.reload();
  });

  const canvas = document.querySelector("#world");
  if (canvas) {
    canvas.addEventListener(
      "webglcontextlost",
      (event) => {
        event.preventDefault();
        lost.hidden = false;
      },
      false
    );
    canvas.addEventListener("webglcontextrestored", () => {
      lost.hidden = true;
      if (window.game) applyLook(window.game);
    });
  }

  let lastModal = "";
  let frames = 0;
  let lastFpsCheck = performance.now();
  let slowWindows = 0;

  const tick = (now) => {
    const game = window.game;
    if (game) {
      applyLook(game);
      showChrome(game);
      if (game.modal !== lastModal) {
        lastModal = game.modal || "";
        maybeGuide(game);
      }
    }
    frames += 1;
    if (now - lastFpsCheck >= 2000) {
      const fps = (frames * 1000) / (now - lastFpsCheck);
      frames = 0;
      lastFpsCheck = now;
      if (game && fps < 24 && game.v?.quality === 1) {
        slowWindows += 1;
        if (slowWindows >= 3) {
          game.v.quality = 0.76;
          game.resize?.();
          slowWindows = 0;
        }
      } else {
        slowWindows = 0;
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
