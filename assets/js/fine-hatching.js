// Each illustration has a light mask (/), a dark mask (\) and an outline.
// Rasterize once at display resolution. Only the reveal clip changes per frame.
(() => {
  const blue = getComputedStyle(document.documentElement).getPropertyValue('--blue').trim();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function surface(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext('2d');
  }

  function polygon(...points) {
    const path = new Path2D();
    path.moveTo(...points[0]);
    for (const point of points.slice(1)) path.lineTo(...point);
    path.closePath();
    return path;
  }

  function circle(x, y, radius) {
    const path = new Path2D();
    path.arc(x, y, radius, 0, 2 * Math.PI);
    return path;
  }

  function arena(x, y, size, light, dark, ink) {
    const point = (a, b) => [x + a * size, y + b * size];
    const facade = new Path2D();
    facade.rect(...point(-0.38, -0.32), 0.76 * size, 0.42 * size);
    const arches = new Path2D();
    for (const row of [-0.25, -0.07]) {
      for (let i = 0; i < 6; i++) {
        const left = -0.33 + i * 0.12;
        arches.moveTo(...point(left, row + 0.1));
        arches.lineTo(...point(left, row + 0.03));
        arches.arc(...point(left + 0.03, row + 0.03), 0.03 * size, Math.PI, 0);
        arches.lineTo(...point(left + 0.06, row + 0.1));
        arches.closePath();
      }
    }
    const car = new Path2D();
    car.moveTo(...point(-0.27, 0.18));
    car.lineTo(...point(-0.27, 0.09));
    car.quadraticCurveTo(...point(-0.27, 0.04), ...point(-0.2, 0.04));
    for (const p of [[-0.13, 0.04], [-0.07, -0.04], [0.08, -0.04], [0.15, 0.04], [0.23, 0.055]]) {
      car.lineTo(...point(...p));
    }
    car.quadraticCurveTo(...point(0.27, 0.065), ...point(0.27, 0.11));
    car.lineTo(...point(0.27, 0.18));
    car.closePath();
    const wheels = new Path2D();
    for (const offset of [-0.16, 0.155]) {
      wheels.addPath(circle(...point(offset, 0.18), 0.055 * size));
    }

    function erase(ctx, path) {
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fill(path);
      ctx.restore();
    }
    light.fill(facade);
    erase(light, arches);
    for (const ctx of [light, dark]) {
      ctx.fill(car);
      erase(ctx, wheels);
    }

    ink.stroke(facade);
    ink.beginPath();
    ink.moveTo(...point(-0.38, -0.12));
    ink.lineTo(...point(0.38, -0.12));
    ink.stroke();
    ink.stroke(arches);
    erase(ink, car);
    erase(ink, wheels);
    ink.stroke(car);
    ink.stroke(wheels);
    ink.beginPath();
    ink.moveTo(...point(0.01, -0.04));
    ink.lineTo(...point(0.01, 0.04));
    ink.moveTo(...point(-0.46, 0.235));
    ink.lineTo(...point(0.46, 0.235));
    ink.moveTo(...point(-0.46, 0.08));
    ink.lineTo(...point(-0.33, 0.08));
    ink.moveTo(...point(-0.43, 0.14));
    ink.lineTo(...point(-0.33, 0.14));
    ink.stroke();
  }

  function drawShape(shape, light, dark, ink) {
    const { width: w, height: h } = ink.canvas;
    const x = w / 2, y = h / 2, size = Math.min(w, h);
    switch (shape) {
      case 'block': {
        const inset = ink.lineWidth / 2;
        light.fillRect(0, 0, w, h);
        dark.fillRect(0, h * 0.62, w, h * 0.38);
        ink.strokeRect(inset, inset, w - 2 * inset, h - 2 * inset);
        ink.beginPath();
        ink.moveTo(0, h * 0.62);
        ink.lineTo(w, h * 0.62);
        ink.stroke();
        break;
      }
      case 'circles': {
        [0.16, 0.26, 0.38].forEach((radius, i) => {
          const path = circle(x + (i - 1) * size * 0.1, y + (1 - i) * size * 0.04, radius * size);
          light.fill(path);
          if (i === 0) dark.fill(path);
          ink.stroke(path);
        });
        break;
      }
      case 'ring': {
        const outer = size * 0.4, inner = size * 0.24;
        const ring = circle(x, y, outer);
        ring.arc(x, y, inner, 0, 2 * Math.PI, true);
        light.fill(ring);
        const wedge = new Path2D();
        const start = Math.PI * 0.15, end = Math.PI * 0.85;
        wedge.arc(x, y, outer, start, end);
        wedge.arc(x, y, inner, end, start, true);
        wedge.closePath();
        dark.fill(wedge);
        ink.stroke(circle(x, y, outer));
        ink.stroke(circle(x, y, inner));
        break;
      }
      case 'cube': {
        const side = size * 0.36, dx = side * 0.866;
        const center = [x, y], bottom = [x, y + side];
        const a = [x - dx, y - side / 2], b = [x + dx, y - side / 2];
        const top = polygon([x, y - side], b, center, a);
        const left = polygon(a, center, bottom, [x - dx, y + side / 2]);
        const right = polygon(center, b, [x + dx, y + side / 2], bottom);
        light.fill(left);
        light.fill(right);
        dark.fill(right);
        for (const face of [top, left, right]) ink.stroke(face);
        break;
      }
      case 'layers': {
        for (let i = 0; i < 3; i++) {
          const sheet = new Path2D();
          sheet.roundRect(w * (0.14 + i * 0.08), h * (0.12 + i * 0.1), w * 0.5, h * 0.56, 6);
          light.fill(sheet);
          if (i === 2) dark.fill(sheet);
          ink.stroke(sheet);
        }
        break;
      }
      case 'arena':
        arena(x, y, size, light, dark, ink);
        break;
      case 'screen': {
        const r = size * 0.2;
        const play = polygon([x - 0.7 * r, y - r], [x + r, y], [x - 0.7 * r, y + r]);
        const disc = circle(x, y, size * 0.34);
        light.fill(disc);
        dark.fill(play);
        ink.stroke(disc);
        ink.stroke(play);
        break;
      }
    }
  }

  function hatch(mask, angle, spacing, ratio) {
    const { width, height } = mask.canvas;
    const lines = surface(width, height);
    const reach = Math.hypot(width, height);
    lines.strokeStyle = blue;
    lines.lineWidth = Math.max(1, 0.9 * ratio);
    lines.save();
    lines.translate(width / 2, height / 2);
    lines.rotate(angle);
    lines.beginPath();
    for (let x = -reach; x <= reach; x += spacing) {
      lines.moveTo(x, -reach);
      lines.lineTo(x, reach);
    }
    lines.stroke();
    lines.restore();
    lines.globalCompositeOperation = 'destination-in';
    lines.drawImage(mask.canvas, 0, 0);
    return lines.canvas;
  }

  function render(canvas) {
    const shape = canvas.dataset.shape;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const box = canvas.getBoundingClientRect();
    const w = canvas.width = Math.max(1, Math.round(box.width * ratio));
    const h = canvas.height = Math.max(1, Math.round(box.height * ratio));
    const light = surface(w, h), dark = surface(w, h), ink = surface(w, h);
    ink.strokeStyle = blue;
    ink.lineWidth = Math.max(1, 1.2 * ratio);
    drawShape(shape, light, dark, ink);
    const spacing = (shape === 'screen' ? 7 : 6) * ratio;
    const image = surface(w, h);
    image.drawImage(hatch(light, Math.PI / 4, spacing, ratio), 0, 0);
    image.drawImage(hatch(dark, -Math.PI / 4, spacing, ratio), 0, 0);
    image.drawImage(ink.canvas, 0, 0);
    return image.canvas;
  }

  const durations = { block: 2200, layers: 2000, arena: 2200 };
  for (const canvas of document.querySelectorAll('canvas[data-shape]')) {
    const context = canvas.getContext('2d');
    if (!context) continue;
    const duration = durations[canvas.dataset.shape] || 1600;
    let image, start, frame;

    function reveal(now) {
      start ??= now;
      const progress = reduced.matches ? 1 : Math.min(1, (now - start) / duration);
      const { width, height } = canvas;
      context.clearRect(0, 0, width, height);
      context.save();
      if (progress < 1) {
        const edge = (width + height) * (1 - (1 - progress) ** 3);
        context.clip(polygon([0, 0], [edge, 0], [0, edge]));
        frame = requestAnimationFrame(reveal);
      }
      context.drawImage(image, 0, 0);
      context.restore();
      if (progress === 1) image = null;
    }

    function paint() {
      cancelAnimationFrame(frame);
      image = render(canvas);
      reveal(performance.now());
    }

    // As on the shared page, run once on entry or after a short fallback delay.
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) init();
    }, { threshold: 0.15 });
    const timer = setTimeout(init, 1500);
    const resize = new ResizeObserver(() => {
      if (canvas.isConnected) paint();
      else resize.disconnect();
    });
    function init() {
      if (start !== undefined) return;
      observer.disconnect();
      clearTimeout(timer);
      resize.observe(canvas);
    }
    if (reduced.matches) init();
    else observer.observe(canvas);
  }
})();
