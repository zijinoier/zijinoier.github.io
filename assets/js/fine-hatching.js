// Each illustration has a light mask (/), a dark mask (\) and an outline.
// The ink pattern stays fixed to the page as the shapes move over it.
(() => {
  const blue = getComputedStyle(document.documentElement).getPropertyValue('--blue').trim();
  const finePointer = matchMedia('(any-hover: hover) and (any-pointer: fine)');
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

  function arena(x, y, size, light, dark, ink, hover, dx) {
    const travel = 0.155 * hover + 0.095 * dx;
    const point = (a, b) => [x + a * size, y + b * size];
    const onCar = (a, b) => point(a + travel, b);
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
    car.moveTo(...onCar(-0.27, 0.18));
    car.lineTo(...onCar(-0.27, 0.09));
    car.quadraticCurveTo(...onCar(-0.27, 0.04), ...onCar(-0.2, 0.04));
    for (const p of [[-0.13, 0.04], [-0.07, -0.04], [0.08, -0.04], [0.15, 0.04], [0.23, 0.055]]) {
      car.lineTo(...onCar(...p));
    }
    car.quadraticCurveTo(...onCar(0.27, 0.065), ...onCar(0.27, 0.11));
    car.lineTo(...onCar(0.27, 0.18));
    car.closePath();
    const wheels = new Path2D(), spokes = new Path2D();
    for (const offset of [-0.16, 0.155]) {
      wheels.addPath(circle(...onCar(offset, 0.18), 0.055 * size));
      for (let i = 0; i < 3; i++) {
        const angle = travel / 0.055 + i * Math.PI * 2 / 3;
        spokes.moveTo(...onCar(offset, 0.18));
        spokes.lineTo(...onCar(offset + 0.055 * Math.cos(angle), 0.18 + 0.055 * Math.sin(angle)));
      }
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
    ink.globalAlpha = hover;
    ink.stroke(spokes);
    ink.globalAlpha = 1;
    ink.beginPath();
    ink.moveTo(...onCar(0.01, -0.04));
    ink.lineTo(...onCar(0.01, 0.04));
    ink.moveTo(...point(-0.46 + travel * 0.4, 0.235));
    ink.lineTo(...point(0.46 + travel * 0.4, 0.235));
    ink.moveTo(...point(-0.46, 0.08));
    ink.lineTo(...onCar(-0.33, 0.08));
    ink.moveTo(...point(-0.43, 0.14));
    ink.lineTo(...onCar(-0.33, 0.14));
    ink.stroke();
  }

  function drawShape(shape, light, dark, ink, { hover, dx, dy }) {
    const { width: w, height: h } = ink.canvas;
    const x = w / 2, y = h / 2, size = Math.min(w, h);
    switch (shape) {
      case 'block': {
        const inset = ink.lineWidth / 2;
        const split = 0.62 - 0.22 * hover + 0.18 * dy;
        const left = h * (split + 0.12 * dx), right = h * (split - 0.12 * dx);
        light.fillRect(0, 0, w, h);
        dark.fill(polygon([0, left], [w, right], [w, h], [0, h]));
        ink.strokeRect(inset, inset, w - 2 * inset, h - 2 * inset);
        ink.beginPath();
        ink.moveTo(0, left);
        ink.lineTo(w, right);
        ink.stroke();
        break;
      }
      case 'circles': {
        // Orbit the smaller circles around the largest without changing tangency.
        const turn = 2.1 * hover + 1.35 * dx - 0.5 * dy;
        const cos = Math.cos(turn), sin = Math.sin(turn);
        const stepX = 0.1 * cos + 0.04 * sin;
        const stepY = 0.1 * sin - 0.04 * cos;
        [0.16, 0.26, 0.38].forEach((radius, i) => {
          const cx = x + size * (0.1 * (1 - hover) + (i - 2) * stepX);
          const cy = y + size * (-0.04 * (1 - hover) + (i - 2) * stepY);
          const path = circle(cx, cy, radius * size);
          light.fill(path);
          if (i === 0) dark.fill(path);
          ink.stroke(path);
        });
        break;
      }
      case 'ring': {
        const outer = size * 0.4, inner = size * (0.24 - 0.035 * hover + 0.035 * dy);
        const ring = circle(x, y, outer);
        ring.arc(x, y, inner, 0, 2 * Math.PI, true);
        light.fill(ring);
        const wedge = new Path2D();
        const turn = Math.PI * (1.15 * hover + 0.65 * dx);
        const start = Math.PI * 0.15 + turn, end = Math.PI * 0.85 + turn;
        wedge.arc(x, y, outer, start, end);
        wedge.arc(x, y, inner, end, start, true);
        wedge.closePath();
        dark.fill(wedge);
        ink.stroke(circle(x, y, outer));
        ink.stroke(circle(x, y, inner));
        break;
      }
      case 'cube': {
        // Orthographic projection of three visible faces, centered on the cube.
        const yaw = Math.PI / 4 + 0.4 * hover + 0.3 * dx;
        const pitch = Math.atan(Math.SQRT1_2) + 0.12 * hover - 0.28 * dy;
        const edge = size * 0.36 * Math.sqrt(1.5);
        const height = edge * Math.cos(pitch);
        const depth = edge * Math.sin(pitch);
        const u = edge * Math.cos(yaw), v = edge * Math.sin(yaw);
        const riseA = depth * Math.sin(yaw), riseB = depth * Math.cos(yaw);
        const cx = x + (u - v) / 2, cy = y + (riseA + riseB - height) / 2;
        const center = [cx, cy], bottom = [cx, cy + height];
        const a = [cx - u, cy - riseA], b = [cx + v, cy - riseB];
        const top = polygon([cx - u + v, cy - riseA - riseB], b, center, a);
        const left = polygon(a, center, bottom, [a[0], a[1] + height]);
        const right = polygon(center, b, [b[0], b[1] + height], bottom);
        light.fill(left);
        light.fill(right);
        dark.fill(right);
        for (const face of [top, left, right]) ink.stroke(face);
        break;
      }
      case 'layers': {
        const page = new Path2D();
        page.roundRect(-w * 0.25, -h * 0.28, w * 0.5, h * 0.56, 6);
        for (const index of [-1, 0, 1]) {
          const cx = w * (0.47 + index * (0.08 + 0.073 * hover) + 0.025 * dx);
          const cy = h * (0.5 + index * (0.1 + 0.02 * hover) + 0.015 * dy);
          const sheet = new Path2D();
          sheet.addPath(page, new DOMMatrix().translate(cx, cy).rotate(index * 8 * hover + 2 * dx));
          light.fill(sheet);
          if (index === 1) dark.fill(sheet);
          ink.stroke(sheet);
        }
        break;
      }
      case 'arena':
        arena(x, y, size, light, dark, ink, hover, dx);
        break;
      case 'screen': {
        const r = size * (0.2 + 0.03 * hover);
        const cx = x + size * (0.025 * hover + 0.04 * dx), cy = y + size * 0.04 * dy;
        const play = polygon([cx - 0.7 * r, cy - r], [cx + r, cy], [cx - 0.7 * r, cy + r]);
        const disc = circle(x, y, size * (0.34 + 0.02 * hover));
        light.fill(disc);
        dark.fill(play);
        ink.stroke(disc);
        ink.stroke(play);
        if (hover > 0) {
          ink.beginPath();
          ink.arc(x, y, size * 0.39, -Math.PI / 2, Math.PI * (1.8 * hover - 0.5));
          ink.stroke();
        }
        break;
      }
    }
  }

  function hatch(width, height, angle, spacing, ratio) {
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
    return lines.canvas;
  }

  // Reuse full-resolution masks and hatch textures throughout a gesture.
  function renderer(canvas) {
    const shape = canvas.dataset.shape;
    const { width: w, height: h } = canvas;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const light = surface(w, h), dark = surface(w, h), ink = surface(w, h);
    ink.strokeStyle = blue;
    ink.lineWidth = Math.max(1, 1.2 * ratio);
    const spacing = (shape === 'screen' ? 7 : 6) * ratio;
    const forward = hatch(w, h, Math.PI / 4, spacing, ratio);
    const backward = hatch(w, h, -Math.PI / 4, spacing, ratio);

    function fill(mask, texture) {
      mask.globalCompositeOperation = 'source-in';
      mask.drawImage(texture, 0, 0);
      mask.globalCompositeOperation = 'source-over';
    }

    return motion => {
      light.clearRect(0, 0, w, h);
      dark.clearRect(0, 0, w, h);
      ink.clearRect(0, 0, w, h);
      drawShape(shape, light, dark, ink, motion);
      fill(light, forward);
      fill(dark, backward);
      light.drawImage(dark.canvas, 0, 0);
      light.drawImage(ink.canvas, 0, 0);
      return light.canvas;
    };
  }

  const durations = { block: 2200, layers: 2000, arena: 2200 };
  for (const canvas of document.querySelectorAll('canvas[data-shape]')) {
    const context = canvas.getContext('2d');
    if (!context) continue;
    const area = canvas.parentElement;
    const duration = durations[canvas.dataset.shape] || 1600;
    const motion = { hover: 0, dx: 0, dy: 0 };
    const target = { ...motion };
    let draw, image, start, last, frame;

    function schedule() {
      if (!frame) frame = requestAnimationFrame(animate);
    }

    function animate(now) {
      frame = null;
      if (!canvas.isConnected) return;
      start ??= now;
      // A preference change can reach this frame before its change event.
      if (reduced.matches) {
        start = now - duration;
        target.hover = target.dx = target.dy = 0;
      }
      const progress = reduced.matches ? 1 : Math.min(1, (now - start) / duration);
      // Time-based damping lets a quick exit reverse the current motion smoothly.
      const elapsed = last == null ? 16 : now - last;
      const blend = reduced.matches ? 1 : 1 - Math.exp(-elapsed / (target.hover ? 155 : 105));
      let moving = false, changed = false;
      for (const key of Object.keys(motion)) {
        const delta = target[key] - motion[key];
        if (!delta) continue;
        changed = true;
        motion[key] += delta * blend;
        if (Math.abs(target[key] - motion[key]) < 0.001) motion[key] = target[key];
        else moving = true;
      }
      if (!image || changed) {
        draw ??= renderer(canvas);
        image = draw(motion);
        if (!target.hover && !moving) draw = null;
      }
      const { width, height } = canvas;
      context.clearRect(0, 0, width, height);
      context.save();
      if (progress < 1) {
        const edge = (width + height) * (1 - (1 - progress) ** 3);
        context.clip(polygon([0, 0], [edge, 0], [0, edge]));
      }
      context.drawImage(image, 0, 0);
      context.restore();
      if (progress < 1 || moving) {
        last = now;
        schedule();
      } else {
        last = null;
        // Stop drawing when still. Keep buffers only until the pointer leaves.
        if (!target.hover) draw = image = null;
      }
    }

    function track(event) {
      if (reduced.matches || !finePointer.matches || event.pointerType === 'touch') return;
      const rect = area.getBoundingClientRect();
      target.hover = 1;
      target.dx = 2 * (event.clientX - rect.left) / rect.width - 1;
      target.dy = 2 * (event.clientY - rect.top) / rect.height - 1;
      if (start !== undefined) schedule();
    }
    function reset() {
      if (!target.hover) return;
      target.hover = target.dx = target.dy = 0;
      if (start !== undefined) schedule();
    }
    area.addEventListener('pointerenter', track);
    area.addEventListener('pointermove', track);
    area.addEventListener('pointerleave', reset);
    area.addEventListener('pointercancel', reset);
    reduced.addEventListener('change', reset);
    finePointer.addEventListener('change', reset);

    // Run the initial reveal once, including for illustrations below the fold.
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) init();
    }, { threshold: 0.15 });
    const timer = setTimeout(init, 1500);
    const resize = new ResizeObserver(() => {
      if (!canvas.isConnected) {
        resize.disconnect();
        reduced.removeEventListener('change', reset);
        finePointer.removeEventListener('change', reset);
        return;
      }
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const box = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.round(box.width * ratio));
      canvas.height = Math.max(1, Math.round(box.height * ratio));
      draw = image = null;
      cancelAnimationFrame(frame);
      animate(performance.now());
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
