(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const artwork = document.querySelectorAll('.t4-door-leaf img, .t4-art-layer img');
  const shader = `
    precision highp float;
    uniform sampler2D art;
    uniform float time, side, phase, design, paint;
    varying vec2 uv;
    // The artwork is 903 × 1600, measured from the outer edge of each door.
    vec2 sway(vec2 p, vec2 center, vec2 radius, float speed, float strength) {
      vec2 local = (p - center) / radius;
      float weight = 1.0 - smoothstep(0.25, 1.0, length(local));
      float t = time * speed + phase + center.y * 0.02;
      float wave = sin(t + local.y * 1.4) + 0.4 * sin(t * 0.63 + local.x * 2.0);
      return weight * strength * vec2(wave, 0.65 * cos(t * 0.81 + local.x));
    }
    // Interior paintings share a floral border. Their additional ornamentation
    // is positioned separately so the portrait, rings and mandap stay anchored.
    vec2 interior(vec2 p) {
      bool left = p.x < 451.5;
      vec2 q = vec2(left ? p.x : 903.0 - p.x, p.y);
      vec2 offset = sway(q, vec2(120, 119), vec2(117, 110), 0.87, 10.5);
      offset += sway(q, vec2(59, 246), vec2(89, 115), 1.04, 7.0);
      offset += sway(q, vec2(249, 60), vec2(83, 64), 0.76, 7.0);
      offset += sway(q, vec2(26, 330), vec2(42, 80), 1.13, 5.0);
      float flowerY = design < 2.5 ? (left ? 1265.0 : 1375.0) : 1410.0;
      offset += sway(q, vec2(103, flowerY), vec2(130, 127), 0.81, 11.0);
      offset += sway(q, vec2(95, 1510), vec2(165, 114), 0.69, 8.0);
      offset += sway(q, vec2(67, 1135), vec2(67, 179), 0.99, 6.5);
      offset += sway(q, vec2(205, 1385), vec2(75, 97), 1.14, 6.0);
      offset += sway(q, vec2(315, 1558), vec2(90, 45), 0.88, 5.0);
      float petal = sin(time * 1.1 + phase + q.y * 0.014);
      offset += vec2(7.0 * petal, 4.0 * cos(time * 0.9 + q.y * 0.01))
        * (1.0 - smoothstep(48.0, 94.0, q.x)) * smoothstep(380.0, 480.0, q.y)
        * (1.0 - smoothstep(1000.0, 1110.0, q.y)) * smoothstep(45.0, 100.0, abs(q.y - 780.0));
      if (design == 2.0) {
        offset += sway(q, left ? vec2(192, 451) : vec2(202, 1100), vec2(135, 84), 0.89, 5.0);
      } else if (design == 4.0) {
        offset += sway(q, vec2(277, 1240), vec2(78, 62), 0.95, 5.0);
        offset += sway(q, vec2(246, 148), vec2(67, 64), 0.85, 4.0);
      } else if (design == 5.0) {
        offset += sway(q, vec2(318, 1025), vec2(135, 70), 0.86, 4.0);
      }
      return offset * vec2(left ? 1.0 : -1.0, 1.0)
        * smoothstep(0.0, 25.0, q.x) * smoothstep(0.0, 24.0, q.y)
        * (1.0 - smoothstep(1570.0, 1600.0, q.y));
    }
    // Layered, irregular pigment fronts on the parchment, in artwork pixels.
    float grain(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }
    float washNoise(vec2 p) {
      vec2 cell = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(grain(cell), grain(cell + vec2(1,0)), f.x),
                 mix(grain(cell + vec2(0,1)), grain(cell + vec2(1,1)), f.x), f.y);
    }
    vec4 watercolor(vec2 p, vec4 ink) {
      if (p.y < 875.0 || p.y > 1460.0 || abs(p.x - 452.0) > 345.0) return ink;
      vec2 paper = vec2(904.0, 1600.0);
      float x = abs(p.x - 452.0);
      float edge = smoothstep(875.0, 910.0, p.y) * (1.0 - smoothstep(1425.0, 1460.0, p.y));
      edge *= 1.0 - smoothstep(305.0, 345.0, x);
      // Preserve the foreground lotus petals and leaves, even where they overlap the steps.
      float flowers = max(smoothstep(0.10, 0.19, ink.r - ink.g), 1.0 - smoothstep(0.74, 0.88, ink.r));
      edge *= 1.0 - flowers * smoothstep(190.0, 250.0, x) * smoothstep(1180.0, 1300.0, p.y);
      vec4 blank = texture2D(art, vec2(452.0 + (p.x - 452.0) * 0.75, 655.0 + (p.y - 875.0) * 0.39) / paper);
      blank.rgb += vec3(0.0, -0.018, -0.032) * smoothstep(1100.0, 1430.0, p.y);
      // The floral crown spreads out from the centre, then the paint flows down the pillars.
      float crown = 0.23 * x / 305.0 + 0.13 * (p.y - 910.0) / 145.0;
      float pillars = 0.29 + 0.49 * (p.y - 1055.0) / 305.0 + 0.07 * x / 305.0;
      float steps = 0.78 + 0.12 * (p.y - 1360.0) / 65.0 + 0.04 * x / 305.0;
      float arrival = mix(crown, pillars, smoothstep(1010.0, 1090.0, p.y));
      arrival = mix(arrival, steps, smoothstep(1320.0, 1380.0, p.y));
      float noise = 0.13 * (washNoise(p / 64.0) - 0.5) + 0.065 * (washNoise(p / 19.0) - 0.5)
                  + 0.024 * (washNoise(p / 4.0) - 0.5);
      float wet = paint * 1.32 - 0.17 - arrival - noise;
      float pigment = 0.38 * smoothstep(-0.07, 0.01, wet) + 0.62 * smoothstep(-0.01, 0.09, wet);
      float rim = smoothstep(-0.045, 0.0, wet) * (1.0 - smoothstep(0.0, 0.045, wet));
      vec4 painted = mix(blank, ink, pigment);
      painted.rgb -= vec3(0.018, 0.034, 0.046) * rim;
      return mix(ink, painted, edge);
    }
    // Sample the painted ornament in its original 903 × 1600 coordinate space.
    vec2 rotatePoint(vec2 point, float angle) {
      float c = cos(angle), s = sin(angle);
      return vec2(c * point.x + s * point.y, -s * point.x + c * point.y);
    }
    vec4 ornament(vec2 p, vec4 original) {
      vec2 size = vec2(903.0, 1600.0);
      vec2 center = vec2(451.5, design == 1.0 ? 793.0 : 800.0);
      vec2 delta = p - center;
      float radius = length(delta);
      if (design == 1.0 && radius < 293.0) {
        vec2 rotated = rotatePoint(delta, time * 0.14);
        vec4 pattern = texture2D(art, (center + rotated) / size);
        return mix(original, pattern, 1.0 - smoothstep(275.0, 293.0, radius));
      }
      if (design != 3.0 || radius < 275.0 || radius > 450.0) return original;

      // Mirror the unobstructed upper arc to complete the circular filigree.
      // This keeps the painted flowers out of the rotating texture.
      vec2 rotated = rotatePoint(delta, time * 0.11);
      float angle = abs(atan(rotated.x, -rotated.y));
      float arc = abs(mod(angle + 0.785398, 1.570796) - 0.785398);
      vec2 source = center + radius * vec2(sin(arc), -cos(arc));
      vec4 frame = texture2D(art, source / size);
      float edge = smoothstep(275.0, 294.0, radius) * (1.0 - smoothstep(417.0, 450.0, radius));
      edge *= smoothstep(52.0, 85.0, min(p.x, 903.0 - p.x));
      // Preserve pink blossoms and dark foliage at their original coordinates.
      float pink = smoothstep(0.09, 0.19, original.r - original.g);
      float leaves = 1.0 - smoothstep(0.68, 0.86, original.r);
      float flowers = max(pink, leaves);
      float upper = 1.0 - smoothstep(0.78, 1.0, length((p - vec2(225, 524)) / vec2(186, 165)));
      float lower = 1.0 - smoothstep(0.80, 1.0, length((p - vec2(678, 1030)) / vec2(179, 167)));
      float stem = 1.0 - smoothstep(0.78, 1.0, length((p - vec2(786, 814)) / vec2(54, 181)));
      float anchored = max(max(upper, lower), stem) * flowers;
      return mix(original, frame, edge * (1.0 - anchored));
    }
    void main() {
      if (design > 0.0) {
        vec2 size = vec2(903.0, 1600.0);
        vec2 p = uv * size;
        vec4 original = texture2D(art, uv + interior(p) / size);
        gl_FragColor = design == 5.0 && paint < 1.0 ? watercolor(p, original) : ornament(p, original);
        return;
      }
      vec2 p = vec2(side < 0.0 ? uv.x : 1.0 - uv.x, uv.y) * vec2(451.5, 1600.0);
      vec2 offset = vec2(0.0);
      if (p.y < 360.0) {
        offset += sway(p, side < 0.0 ? vec2(150, 130) : vec2(113, 190), vec2(143, 132), 0.91, 5.8);
        offset += sway(p, vec2(62, 45), vec2(105, 115), 0.72, 3.1);
        offset += sway(p, side < 0.0 ? vec2(279, 56) : vec2(256, 55), vec2(101, 70), 1.12, 4.2);
        offset += sway(p, vec2(81, 270), vec2(112, 96), 1.06, 4.5);
        offset += sway(p, vec2(14, 187), vec2(53, 131), 0.84, 3.5);
      } else if (p.y > 1170.0) {
        offset += sway(p, side < 0.0 ? vec2(105, 1435) : vec2(103, 1484), vec2(151, 132), 0.79, 5.4);
        offset += sway(p, vec2(91, 1303), vec2(125, 103), 1.04, 4.5);
        offset += sway(p, vec2(206, 1551), vec2(156, 88), 0.68, 4.4);
        offset += sway(p, vec2(321, 1474), vec2(74, 105), 1.13, 4.6);
        offset += sway(p, vec2(25, 1245), vec2(58, 96), 0.87, 3.4);
      }
      // Keep the gilt border and the seam fixed. The embossed vines move more subtly.
      float border = smoothstep(8.0, 28.0, abs(p.x - 52.0));
      float vines = smoothstep(325.0, 400.0, p.y) * (1.0 - smoothstep(1150.0, 1260.0, p.y));
      offset += vec2(sin(time * 0.81 + p.y * 0.023 + phase), cos(time * 0.78 + p.x * 0.024 + phase))
        * 3.2 * vines * border * (1.0 - smoothstep(120.0, 290.0, p.x));
      offset *= 1.85 * smoothstep(0.0, 28.0, p.x) * (1.0 - smoothstep(365.0, 430.0, p.x));
      offset *= smoothstep(0.0, 24.0, p.y) * (1.0 - smoothstep(1570.0, 1600.0, p.y));
      gl_FragColor = texture2D(art, uv + offset * vec2(-side / 451.5, 1.0 / 1600.0));
    }
  `;
  function animateArtwork(image, index) {
    const layer = image.parentElement;
    const interior = layer.classList.contains('t4-art-layer');
    const side = index % 2 ? 1 : -1;
    const design = interior ? ['diamond', 'arch', 'circle', 'rings', 'mandap'].indexOf(layer.id.slice(4)) + 1 : 0;
    // Local file previews and devices without WebGL use CSS-driven regions.
    function fallback() {
      if (design === 5) {
        const wash = document.createElement('div');
        wash.className = 't4-mandap-wash';
        layer.append(wash);
      }
      const regions = interior ? ['upper', 'lower', 'vine', 'upper-right', 'lower-right', 'vine-right'] : ['upper', 'lower', 'vine'];

      for (const region of regions) {
        const layer = image.cloneNode();
        layer.className = 't4-floral-fallback ' + region;
        layer.style.animationDelay = -Math.random() * 8 + 's';
        image.after(layer);
      }
    }
    if (location.protocol === 'file:') return fallback();
    const canvas = document.createElement('canvas');
    // An empty or discarded drawing buffer must expose the original artwork.
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false });
    if (!gl) return fallback();
    canvas.hidden = true;
    let failed = false;
    function useFallback() {
      if (failed) return;
      failed = true;
      canvas.remove();
      fallback();
    }
    canvas.addEventListener("webglcontextlost", useFallback, { once: true });
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const program = gl.createProgram();
    function attach(type, source) {
      const stage = gl.createShader(type);
      gl.shaderSource(stage, source);
      gl.compileShader(stage);
      gl.attachShader(program, stage);
    }
    attach(gl.VERTEX_SHADER, `
      attribute vec2 point;
      varying vec2 uv;
    void main() {
        uv = vec2(point.x, -point.y) * 0.5 + 0.5;
        gl_Position = vec4(point, 0.0, 1.0);
      }
    `);
    attach(gl.FRAGMENT_SHADER, shader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return fallback();
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const point = gl.getAttribLocation(program, 'point');
    gl.enableVertexAttribArray(point);
    gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    } catch {
      return useFallback();
    }
    if (gl.getError() !== gl.NO_ERROR) return useFallback();
    gl.uniform1f(gl.getUniformLocation(program, 'design'), design);
    gl.uniform1f(gl.getUniformLocation(program, 'side'), side);
    gl.uniform1f(gl.getUniformLocation(program, 'phase'), Math.random() * 6.28);
    const clock = gl.getUniformLocation(program, 'time');
    const paint = gl.getUniformLocation(program, 'paint');
    canvas.className = 't4-floral-motion';
    canvas.setAttribute('aria-hidden', 'true');
    image.after(canvas);
    let previous = 0;
    function tick(now) {
      if (failed) return;
      if (gl.isContextLost()) return useFallback();
      const hidden = motion.matches || (interior ? Number(layer.style.opacity) < 0.01 :
        image.closest('.t4-intro-overlay').classList.contains('curtains-parting'));
      if (hidden) {
        canvas.hidden = true;
      } else if (canvas.hidden || now - previous >= 16) {
        gl.uniform1f(clock, now / 1000);
        if (design === 5) gl.uniform1f(paint, Number(layer.dataset.paint ?? 1));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (canvas.hidden && gl.getError() !== gl.NO_ERROR) return useFallback();
        canvas.hidden = false;
        previous = now;
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  artwork.forEach((image, index) => {
    const start = () => animateArtwork(image, index);
    if (image.naturalWidth) start();
    else image.addEventListener('load', start, { once: true });
  });
})();
