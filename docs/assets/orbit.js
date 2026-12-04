const stage = document.querySelector(".stage");
const canvas = stage.querySelector("canvas");
const context = canvas.getContext("2d");
const pauseButton = stage.querySelector(".pause");

if (context && getComputedStyle(canvas).position === "absolute") {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const stars = Array.from({ length: 130 }, (_, index) => ({
    x: ((index * 137.508) % 1000) / 1000,
    y: ((index * 91.407) % 1000) / 1000,
    size: index % 14 === 0 ? 1.45 : .65,
    opacity: .16 + (index % 8) * .055,
  }));
  const sphere = Array.from({ length: 600 }, (_, index) => {
    const y = 1 - 2 * (index + .5) / 600;
    const radius = Math.sqrt(1 - y * y);
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    return [Math.cos(angle) * radius, y, Math.sin(angle) * radius];
  });
  const aim = { x: 0, y: 0 };
  const tilt = { x: 0, y: 0 };
  let width = 0;
  let height = 0;
  let phase = .6;
  let paused = reducedMotion.matches;
  let visible = true;
  let frame = 0;
  let previousTime = 0;

  function draw() {
    const centerX = width * .5 + tilt.x * 17;
    const centerY = height * .51 + tilt.y * 12;
    const radius = Math.min(width * .225, height * .245);
    if (radius <= 0) return;

    const background = context.createRadialGradient(centerX, centerY, 0, centerX, centerY, width * .72);
    background.addColorStop(0, "#3a245f");
    background.addColorStop(.49, "#211637");
    background.addColorStop(1, "#130f21");
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    context.beginPath();
    for (let x = width % 32 / 2; x < width; x += 32) {
      context.moveTo(x, 0);
      context.lineTo(x, height);
    }
    for (let y = height % 32 / 2; y < height; y += 32) {
      context.moveTo(0, y);
      context.lineTo(width, y);
    }
    context.strokeStyle = "#b398f320";
    context.stroke();

    for (const star of stars) {
      context.fillStyle = `rgba(210, 187, 255, ${star.opacity})`;
      context.fillRect(star.x * width, star.y * height, star.size, star.size);
    }

    const rotation = -.33 + tilt.x * .27;
    const flatten = .28 + tilt.y * .12;
    const ringPoint = (distance, angle) => [
      centerX + distance * (Math.cos(angle) * Math.cos(rotation) - Math.sin(angle) * flatten * Math.sin(rotation)),
      centerY + distance * (Math.cos(angle) * Math.sin(rotation) + Math.sin(angle) * flatten * Math.cos(rotation)),
    ];

    function drawRings(start, end) {
      [.98, 1.13, 1.28, 1.43, 1.62].forEach((factor, index) => {
        context.beginPath();
        context.ellipse(centerX, centerY, radius * factor, radius * factor * flatten, rotation, start, end);
        context.strokeStyle = index === 3 ? "#c4a0ffae" : "#b696f658";
        context.stroke();
      });
      for (let index = 0; index < 92; index++) {
        const angle = (index * 2.39996 + phase * .75) % (2 * Math.PI);
        if (angle < start || angle >= end) continue;
        const [x, y] = ringPoint(radius * (1.08 + (index % 11) * .053), angle);
        context.fillStyle = index % 7 === 0 ? "#ffdab3" : "#caa7ffa0";
        context.fillRect(x, y, index % 7 === 0 ? 2 : 1, index % 7 === 0 ? 2 : 1);
      }
    }

    drawRings(Math.PI, 2 * Math.PI);

    const glow = context.createRadialGradient(centerX - radius * .3, centerY - radius * .32, 0, centerX, centerY, radius);
    glow.addColorStop(0, "#a177f1");
    glow.addColorStop(.52, "#6946a7");
    glow.addColorStop(1, "#24153c");
    context.fillStyle = glow;
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, 2 * Math.PI);
    context.fill();

    const cosine = Math.cos(phase + tilt.x);
    const sine = Math.sin(phase + tilt.x);
    for (const [x, y, z] of sphere) {
      const depth = z * cosine - x * sine;
      if (depth < 0) continue;
      const projectedX = x * cosine + z * sine;
      const projectedY = y * .979 + depth * (.20 + tilt.y * .12);
      const light = Math.max(.16, .48 + depth * .28 - y * .22 - projectedX * .12);
      context.fillStyle = `rgba(240, 217, 255, ${light})`;
      context.beginPath();
      context.arc(centerX + projectedX * radius * .99, centerY + projectedY * radius * .96, .55 + depth * .9, 0, 2 * Math.PI);
      context.fill();
    }

    drawRings(0, Math.PI);
    const [moonX, moonY] = ringPoint(radius * 1.43, phase * .68);
    context.fillStyle = "#ffe2b5";
    context.shadowColor = "#ffca87";
    context.shadowBlur = 14;
    context.beginPath();
    context.arc(moonX, moonY, 3.8, 0, 2 * Math.PI);
    context.fill();
    context.shadowBlur = 0;
  }

  function tick(time) {
    frame = 0;
    const elapsed = previousTime ? Math.min(time - previousTime, 34) : 0;
    previousTime = time;
    phase += elapsed * .00045;
    tilt.x += (aim.x - tilt.x) * .09;
    tilt.y += (aim.y - tilt.y) * .09;
    draw();
    updateLoop();
  }

  function updateLoop() {
    if (!paused && visible) {
      if (!frame) frame = requestAnimationFrame(tick);
      return;
    }
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    previousTime = 0;
  }

  function setPaused(nextPaused) {
    paused = nextPaused;
    pauseButton.textContent = paused ? "Play motion" : "Pause motion";
    updateLoop();
  }

  stage.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    const rect = stage.getBoundingClientRect();
    aim.x = (event.clientX - rect.left) / rect.width * 2 - 1;
    aim.y = (event.clientY - rect.top) / rect.height * 2 - 1;
  });
  stage.addEventListener("pointerleave", () => {
    aim.x = 0;
    aim.y = 0;
  });
  pauseButton.addEventListener("click", () => setPaused(!paused));
  reducedMotion.addEventListener("change", (event) => setPaused(event.matches));
  new ResizeObserver(() => {
    width = stage.clientWidth;
    height = stage.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  }).observe(stage);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateLoop();
  }).observe(stage);
  pauseButton.hidden = false;
  setPaused(paused);
}
