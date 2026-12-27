(() => {
  'use strict';

  const active = new WeakMap();
  const DURATION = 660;
  const COLUMNS = 28;
  const KEY_PROGRESS = [0, 0.18, 0.38, 0.58, 0.78, 1];
  const EXPORTED_SHAPE_KEYS = 'AAAAAJIEAAAlCQAAtw0AAEkSAADbFgAAbhsAAAAgAACSJAAAJCkAALYtAABJMgAA2zYAAG07AAAAQAAAkkQAACRJAAC2TQAASVIAANtWAABtWwAA/18AAJFkAAAkaQAAtm0AAEhyAADadgAAbXsAAP9/AAAAAAAAkgQhACMJUwCzDZYAQhLvAM8WXwFZG+gB4B+LAmMkSgPgKCUEWC0eBcgxNQYxNmoHkTq8COg+LQo1Q7oLd0djDa5LKA/aTwcR+lP+EhBYDBUaXC4XG2BkGRJkqhsBaP8d6WtfIMtvyCKqczclhneqJwAAAACQBEYAHgmuAKcNPQErEvgBpRbjAhQbAQRzH1YFwCPiBvcnqAgTLKgKEjDgDO8zUg+oN/oROTvWFKA+5BfbQR8b6USGHspHEyJ+SsMlBk2RKWRPei2cUXkxsFOMNaRVrTl+V9w9RFkSQvtaT0arXI9KAAAAAI0EawAVCQkBkw3jAQIS/gJdFmIEnRoRBroeDwiuIlwKbib4DPQp4Q85LRQTNDCLFuAyQRo5NS0eOjdIIuM4iyYyOuwqKjtkL8w76zMdPHo4IzwNPeM7nUFmOylGtTqtStg5Kk/ZOKFTwzcSWKI2f1wAAAAAiQSQAAgJZAF2DYcCyRECBPgV2QX3GRIIuR2sCjAhpw1RJP0QDiemFFwpmBgzK8gciywmIWAtpSWxLTQqgC3FLtAsSjOpK7c3EioAPBcoH0DCJQ1EHyPJRzogU0sgHa9O2hngUXYW8FT8EuhXeA/UWgAAAACEBLgA9gjHAUwNOgN3ERkFaBVrBwwZMApOHGQNHB8AEWUh9hQXIzQZJySmHY4kNCJHJMQmVSM9K78hhy+RH4wz2hw5N6sZgToYFlo9NBLBPxIOtUHCCTtDVAVbRNMAIkVH/J1Ft/feRSXz9kWS7vhF';

  const clamp = value => Math.max(0, Math.min(1, value));

  // Quantized x/z coordinates exported from the six Blender 5.3 shape keys.
  const blenderKeys = (() => {
    const binary = atob(EXPORTED_SHAPE_KEYS);
    const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
    const values = new Int16Array(bytes.buffer);
    const keys = [];
    let cursor = 0;
    for (let key = 0; key < KEY_PROGRESS.length; key += 1) {
      const points = [];
      for (let column = 0; column <= COLUMNS; column += 1) {
        points.push({x: values[cursor++] / 32767, z: values[cursor++] / 32767});
      }
      keys.push(points);
    }
    return keys;
  })();

  function profile(progress) {
    let upper = KEY_PROGRESS.findIndex(key => key >= progress);
    if (upper < 1) upper = 1;
    const lower = upper - 1;
    const blend = clamp((progress - KEY_PROGRESS[lower]) / (KEY_PROGRESS[upper] - KEY_PROGRESS[lower]));
    const points = blenderKeys[lower].map((point, column) => ({
      x: point.x + (blenderKeys[upper][column].x - point.x) * blend,
      z: point.z + (blenderKeys[upper][column].z - point.z) * blend,
    }));
    for (let column = 1; column < points.length; column += 1) {
      points[column].angle = Math.atan2(points[column].z - points[column - 1].z, points[column].x - points[column - 1].x);
    }
    return points;
  }

  function inflate(triangle, amount = 0.65) {
    const center = triangle.reduce((sum, point) => ({x: sum.x + point.x / 3, y: sum.y + point.y / 3}), {x: 0, y: 0});
    return triangle.map(point => {
      const length = Math.hypot(point.x - center.x, point.y - center.y) || 1;
      return {
        x: point.x + (point.x - center.x) / length * amount,
        y: point.y + (point.y - center.y) / length * amount,
      };
    });
  }

  function triangle(ctx, image, source, destination) {
    const [s0, s1, s2] = source;
    const [d0, d1, d2] = inflate(destination);
    const denominator = s0.x * (s1.y - s2.y) + s1.x * (s2.y - s0.y) + s2.x * (s0.y - s1.y);
    if (Math.abs(denominator) < 0.0001) return;

    const a = (d0.x * (s1.y - s2.y) + d1.x * (s2.y - s0.y) + d2.x * (s0.y - s1.y)) / denominator;
    const c = (d0.x * (s2.x - s1.x) + d1.x * (s0.x - s2.x) + d2.x * (s1.x - s0.x)) / denominator;
    const e = (d0.x * (s1.x * s2.y - s2.x * s1.y) + d1.x * (s2.x * s0.y - s0.x * s2.y) + d2.x * (s0.x * s1.y - s1.x * s0.y)) / denominator;
    const b = (d0.y * (s1.y - s2.y) + d1.y * (s2.y - s0.y) + d2.y * (s0.y - s1.y)) / denominator;
    const d = (d0.y * (s2.x - s1.x) + d1.y * (s0.x - s2.x) + d2.y * (s1.x - s0.x)) / denominator;
    const f = (d0.y * (s1.x * s2.y - s2.x * s1.y) + d1.y * (s2.x * s0.y - s0.x * s2.y) + d2.y * (s0.x * s1.y - s1.x * s0.y)) / denominator;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(d0.x, d0.y);
    ctx.lineTo(d1.x, d1.y);
    ctx.lineTo(d2.x, d2.y);
    ctx.closePath();
    ctx.clip();
    ctx.transform(a, b, c, d, e, f);
    ctx.drawImage(image, 0, 0);
    ctx.restore();
  }

  function pagePoint(point, v, width, height, direction, offsetX, offsetY) {
    const perspective = 1 / (1 + point.z * 0.62);
    let x = point.x * perspective;
    if (direction < 0) x = 1 - x;
    return {
      x: offsetX + x * width,
      y: offsetY + height * (0.5 + (v - 0.5) * perspective + point.z * 0.045),
    };
  }

  function render(ctx, image, progress, direction, width, height, offsetX, offsetY) {
    const points = profile(progress);
    const opacity = progress < 0.86 ? 1 : clamp((1 - progress) / 0.14);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.globalAlpha = opacity;

    const top = points.map(point => pagePoint(point, 0, width, height, direction, offsetX, offsetY));
    const bottom = points.map(point => pagePoint(point, 1, width, height, direction, offsetX, offsetY));

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(top[0].x, top[0].y);
    top.slice(1).forEach(point => ctx.lineTo(point.x, point.y));
    [...bottom].reverse().forEach(point => ctx.lineTo(point.x, point.y));
    ctx.closePath();
    ctx.shadowColor = 'rgba(0,0,0,.62)';
    ctx.shadowBlur = Math.max(10, width * 0.055);
    ctx.shadowOffsetX = direction * width * 0.025;
    ctx.shadowOffsetY = height * 0.018;
    ctx.fillStyle = 'rgba(8,7,12,.18)';
    ctx.fill();
    ctx.restore();

    const sourceWidth = image.naturalWidth || image.width;
    const sourceHeight = image.naturalHeight || image.height;
    for (let column = 0; column < COLUMNS; column += 1) {
      const sourceLeft = direction > 0 ? column / COLUMNS : 1 - column / COLUMNS;
      const sourceRight = direction > 0 ? (column + 1) / COLUMNS : 1 - (column + 1) / COLUMNS;
      const s0 = {x: sourceLeft * sourceWidth, y: 0};
      const s1 = {x: sourceRight * sourceWidth, y: 0};
      const s2 = {x: sourceRight * sourceWidth, y: sourceHeight};
      const s3 = {x: sourceLeft * sourceWidth, y: sourceHeight};
      const d0 = top[column];
      const d1 = top[column + 1];
      const d2 = bottom[column + 1];
      const d3 = bottom[column];
      const facing = Math.cos(points[column + 1].angle || 0);

      if (facing > -0.08) {
        triangle(ctx, image, [s0, s1, s2], [d0, d1, d2]);
        triangle(ctx, image, [s0, s2, s3], [d0, d2, d3]);
      } else {
        ctx.beginPath();
        ctx.moveTo(d0.x, d0.y);
        ctx.lineTo(d1.x, d1.y);
        ctx.lineTo(d2.x, d2.y);
        ctx.lineTo(d3.x, d3.y);
        ctx.closePath();
        ctx.fillStyle = `rgba(222,217,207,${0.82 + Math.abs(facing) * 0.14})`;
        ctx.fill();
      }

      ctx.beginPath();
      ctx.moveTo(d0.x, d0.y);
      ctx.lineTo(d1.x, d1.y);
      ctx.lineTo(d2.x, d2.y);
      ctx.lineTo(d3.x, d3.y);
      ctx.closePath();
      const shade = clamp((1 - facing) * 0.18 + points[column + 1].z * 0.14);
      ctx.fillStyle = `rgba(18,14,25,${shade})`;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  window.turnPage = function turnPage(host, fromImg, toImg, direction = 1) {
    active.get(host)?.();
    direction = direction < 0 ? -1 : 1;

    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'absolute',
      left: '-12%',
      top: '-7%',
      width: '124%',
      height: '114%',
      zIndex: '4',
      pointerEvents: 'none',
    });
    host.append(canvas);

    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const hostWidth = Math.max(1, host.clientWidth);
    const hostHeight = Math.max(1, host.clientHeight);
    canvas.width = Math.round(hostWidth * 1.24 * ratio);
    canvas.height = Math.round(hostHeight * 1.14 * ratio);
    const ctx = canvas.getContext('2d', {alpha: true});
    if (!ctx) {
      canvas.remove();
      return () => {};
    }
    ctx.scale(ratio, ratio);
    const canvasWidth = canvas.width / ratio;
    const canvasHeight = canvas.height / ratio;
    const offsetX = canvasWidth * 0.12 / 1.24;
    const offsetY = canvasHeight * 0.07 / 1.14;

    let frame = 0;
    let cancelled = false;
    const started = performance.now();
    const ease = value => value * value * (3 - 2 * value);

    function cleanup() {
      if (cancelled) return;
      cancelled = true;
      cancelAnimationFrame(frame);
      canvas.remove();
      if (active.get(host) === cleanup) active.delete(host);
    }

    function tick(now) {
      const elapsed = clamp((now - started) / DURATION);
      render(ctx, fromImg, ease(elapsed), direction, hostWidth, hostHeight, offsetX, offsetY);
      if (elapsed < 1 && !cancelled) frame = requestAnimationFrame(tick);
      else cleanup();
    }

    active.set(host, cleanup);
    render(ctx, fromImg, 0, direction, hostWidth, hostHeight, offsetX, offsetY);
    frame = requestAnimationFrame(tick);
    return cleanup;
  };
})();
