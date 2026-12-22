/* Hand-drawn SVG Scene Renderer & Animator for Absurd Trolley Problems */
window.SceneRenderer = (function () {
  const NS = "http://www.w3.org/2000/svg";

  function el(tag, attrs, parent) {
    const node = document.createElementNS(NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v !== undefined && v !== null) node.setAttribute(k, String(v));
      }
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function txt(str, attrs, parent) {
    const node = el("text", attrs, parent);
    node.textContent = str;
    return node;
  }

  /* Path math helpers */
  function pointOnBottom(t) {
    return { x: 80 + t * 790, y: 296, angle: 0 };
  }

  function cubicPt(p0, p1, p2, p3, u) {
    const mu = 1 - u;
    const x =
      mu * mu * mu * p0.x +
      3 * mu * mu * u * p1.x +
      3 * mu * u * u * p2.x +
      u * u * u * p3.x;
    const y =
      mu * mu * mu * p0.y +
      3 * mu * mu * u * p1.y +
      3 * mu * u * u * p2.y +
      u * u * u * p3.y;
    const dx =
      3 * mu * mu * (p1.x - p0.x) +
      6 * mu * u * (p2.x - p1.x) +
      3 * u * u * (p3.x - p2.x);
    const dy =
      3 * mu * mu * (p1.y - p0.y) +
      6 * mu * u * (p2.y - p1.y) +
      3 * u * u * (p3.y - p2.y);
    return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
  }

  function pointOnTop(t) {
    // 0..0.30 straight into junction (80 -> 320), 0.30..0.68 curve up to (590,148), 0.68..1 straight to (870,148)
    if (t < 0.3) {
      const u = t / 0.3;
      return { x: 80 + u * 240, y: 296, angle: 0 };
    }
    if (t < 0.68) {
      const u = (t - 0.3) / 0.38;
      return cubicPt(
        { x: 320, y: 296 },
        { x: 455, y: 296 },
        { x: 470, y: 148 },
        { x: 590, y: 148 },
        u
      );
    }
    const u = (t - 0.68) / 0.32;
    return { x: 590 + u * 280, y: 148, angle: 0 };
  }

  function pointOnLoop(t) {
    const cx = 610;
    const cy = 228;
    const rx = 185;
    const ry = 104;
    const theta = Math.PI - t * Math.PI * 2;
    const x = cx + Math.cos(theta) * rx;
    const y = cy + Math.sin(theta) * ry;
    const dx = Math.sin(theta) * rx;
    const dy = -Math.cos(theta) * ry;
    return { x, y, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
  }

  /* Draw wood ties along a sampled path */
  function drawTiesAlong(parent, fn, startT, endT, steps, halfLen) {
    for (let i = 0; i <= steps; i++) {
      const t = startT + (endT - startT) * (i / steps);
      const p = fn(t);
      const rad = ((p.angle + 90) * Math.PI) / 180;
      const dx = Math.cos(rad) * halfLen;
      const dy = Math.sin(rad) * halfLen;
      el(
        "line",
        {
          x1: (p.x - dx).toFixed(1),
          y1: (p.y - dy).toFixed(1),
          x2: (p.x + dx).toFixed(1),
          y2: (p.y + dy).toFixed(1),
          stroke: "#8c6d53",
          "stroke-width": 7,
          "stroke-linecap": "round",
        },
        parent
      );
      el(
        "line",
        {
          x1: (p.x - dx).toFixed(1),
          y1: (p.y - dy).toFixed(1),
          x2: (p.x + dx).toFixed(1),
          y2: (p.y + dy).toFixed(1),
          stroke: "#1c1c1c",
          "stroke-width": 1.6,
          "stroke-linecap": "round",
          opacity: 0.45,
        },
        parent
      );
    }
  }

  function drawRailPair(parent, dTop, dBot) {
    [dTop, dBot].forEach((d) => {
      el("path", { d, fill: "none", stroke: "#1c1c1c", "stroke-width": 6, "stroke-linecap": "round" }, parent);
      el("path", { d, fill: "none", stroke: "#d5d8dc", "stroke-width": 2.4, "stroke-linecap": "round" }, parent);
    });
  }

  function drawBackdrop(svg) {
    // Subtle sky tint & clouds
    el("rect", { x: 0, y: 0, width: 920, height: 420, fill: "#fcfbf7" }, svg);

    // Distant hand-drawn hills
    el(
      "path",
      {
        d: "M 0 112 Q 150 58 310 102 T 660 88 T 920 104 L 920 420 L 0 420 Z",
        fill: "#f2efe6",
        stroke: "#ded9cc",
        "stroke-width": 2,
      },
      svg
    );

    // Cute minimal clouds
    [
      [130, 52, 0.9],
      [440, 42, 0.75],
      [785, 58, 1.0],
    ].forEach(([cx, cy, s]) => {
      const g = el("g", { transform: `translate(${cx},${cy}) scale(${s})`, opacity: 0.75 }, svg);
      el(
        "path",
        {
          d: "M -34 10 C -40 10 -42 -4 -28 -6 C -26 -18 -8 -22 0 -10 C 8 -20 26 -14 24 -2 C 36 -2 38 10 26 10 Z",
          fill: "#fff",
          stroke: "#c9c4b8",
          "stroke-width": 2,
          "stroke-linejoin": "round",
        },
        g
      );
    });

    // Subtle grass tufts
    [
      [60, 210],
      [165, 360],
      [395, 378],
      [690, 368],
      [830, 218],
      [470, 96],
    ].forEach(([x, y]) => {
      el(
        "path",
        {
          d: `M ${x - 8} ${y} l 4 -9 l 4 7 l 3 -10 l 4 12`,
          fill: "none",
          stroke: "#b8c7ab",
          "stroke-width": 2.2,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        },
        svg
      );
    });
  }

  /* Draw standard splitting tracks */
  function drawSplitTracks(svg, previewMode) {
    const tracksG = el("g", { id: "tracksLayer" }, svg);

    // Ties
    drawTiesAlong(tracksG, pointOnBottom, -0.04, 1.04, 28, 22);
    drawTiesAlong(tracksG, pointOnTop, 0.34, 1.04, 18, 22);

    // Steel rails
    drawRailPair(
      tracksG,
      "M 20 282 L 905 282",
      "M 20 310 L 905 310"
    );
    drawRailPair(
      tracksG,
      "M 320 282 C 445 282 465 134 590 134 L 905 134",
      "M 320 310 C 460 310 478 162 590 162 L 905 162"
    );

    // Optional hover/preview highlight path
    const topHi = el(
      "path",
      {
        id: "highlightTop",
        d: "M 320 296 C 455 296 470 148 590 148 L 895 148",
        fill: "none",
        stroke: "#d93829",
        "stroke-width": 6,
        "stroke-dasharray": "12 12",
        "stroke-linecap": "round",
        opacity: previewMode === "pull" ? 0.55 : 0,
        class: "track-highlight",
      },
      tracksG
    );
    const botHi = el(
      "path",
      {
        id: "highlightBottom",
        d: "M 320 296 L 895 296",
        fill: "none",
        stroke: "#1f2937",
        "stroke-width": 6,
        "stroke-dasharray": "12 12",
        "stroke-linecap": "round",
        opacity: previewMode === "nothing" ? 0.42 : 0,
        class: "track-highlight",
      },
      tracksG
    );
    return { topHi, botHi };
  }

  function drawLoopTracks(svg) {
    const tracksG = el("g", { id: "tracksLayer" }, svg);
    // Entry track to loop
    drawTiesAlong(tracksG, (t) => ({ x: 20 + t * 405, y: 228, angle: 0 }), 0, 1, 13, 22);
    drawRailPair(tracksG, "M 20 214 L 425 214", "M 20 242 L 425 242");

    // Loop ties
    drawTiesAlong(tracksG, pointOnLoop, 0, 0.99, 32, 20);
    // Outer & inner ellipse rails
    el("ellipse", { cx: 610, cy: 228, rx: 199, ry: 118, fill: "none", stroke: "#1c1c1c", "stroke-width": 6 }, tracksG);
    el("ellipse", { cx: 610, cy: 228, rx: 199, ry: 118, fill: "none", stroke: "#d5d8dc", "stroke-width": 2.4 }, tracksG);
    el("ellipse", { cx: 610, cy: 228, rx: 171, ry: 90, fill: "none", stroke: "#1c1c1c", "stroke-width": 6 }, tracksG);
    el("ellipse", { cx: 610, cy: 228, rx: 171, ry: 90, fill: "none", stroke: "#d5d8dc", "stroke-width": 2.4 }, tracksG);

    // Center island label
    txt("ETERNAL LOOP", { x: 610, y: 224, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "#555" }, tracksG);
    txt("no exits built", { x: 610, y: 245, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#8a867c" }, tracksG);
  }

  /* Stick figure helper */
  function drawStickPerson(parent, x, y, opts = {}) {
    const g = el("g", { transform: `translate(${x},${y}) scale(${opts.scale || 1})` }, parent);
    const bodyColor = opts.color || "#181818";
    const fill = opts.headFill || "#fff";
    const horizontal = Boolean(opts.lying);

    if (horizontal) {
      // Sleeping horizontally
      el("line", { x1: -14, y1: 6, x2: 12, y2: 6, stroke: bodyColor, "stroke-width": 3, "stroke-linecap": "round" }, g);
      el("line", { x1: 12, y1: 6, x2: 20, y2: 12, stroke: bodyColor, "stroke-width": 2.8, "stroke-linecap": "round" }, g);
      el("line", { x1: 12, y1: 6, x2: 22, y2: 2, stroke: bodyColor, "stroke-width": 2.8, "stroke-linecap": "round" }, g);
      el("circle", { cx: -20, cy: 4, r: 8, fill, stroke: bodyColor, "stroke-width": 2.6 }, g);
      // Closed sleeping eyes
      el("path", { d: "M -23 3 q 2 2 4 0", fill: "none", stroke: bodyColor, "stroke-width": 1.6 }, g);
      txt("Z", { x: -16, y: -8, "font-size": 10, "font-weight": 800, fill: "#4b5563" }, g);
      txt("z", { x: -9, y: -15, "font-size": 8, "font-weight": 800, fill: "#6b7280" }, g);
      return g;
    }

    // Little red rope around waist if tied
    const rope = opts.rope !== false;
    // Legs
    el("line", { x1: 0, y1: 8, x2: -7, y2: 24, stroke: bodyColor, "stroke-width": 2.9, "stroke-linecap": "round" }, g);
    el("line", { x1: 0, y1: 8, x2: 7, y2: 24, stroke: bodyColor, "stroke-width": 2.9, "stroke-linecap": "round" }, g);
    // Torso
    el("line", { x1: 0, y1: -10, x2: 0, y2: 8, stroke: bodyColor, "stroke-width": 3, "stroke-linecap": "round" }, g);
    // Arms (panicking or posed)
    if (opts.armsUp) {
      el("line", { x1: 0, y1: -6, x2: -11, y2: -17, stroke: bodyColor, "stroke-width": 2.6, "stroke-linecap": "round" }, g);
      el("line", { x1: 0, y1: -6, x2: 11, y2: -17, stroke: bodyColor, "stroke-width": 2.6, "stroke-linecap": "round" }, g);
    } else {
      el("line", { x1: 0, y1: -6, x2: -10, y2: 2, stroke: bodyColor, "stroke-width": 2.6, "stroke-linecap": "round" }, g);
      el("line", { x1: 0, y1: -6, x2: 10, y2: 2, stroke: bodyColor, "stroke-width": 2.6, "stroke-linecap": "round" }, g);
    }
    if (rope) {
      el("line", { x1: -7, y1: 2, x2: 7, y2: 2, stroke: "#b45309", "stroke-width": 3, "stroke-linecap": "round" }, g);
    }
    // Special costume
    if (opts.coat) {
      el("path", { d: "M -7 -9 L 7 -9 L 9 10 L -9 10 Z", fill: opts.coat, stroke: bodyColor, "stroke-width": 2 }, g);
    }
    // Head
    el("circle", { cx: 0, cy: -19, r: 9.5, fill, stroke: bodyColor, "stroke-width": 2.7 }, g);

    // Eyes / face
    if (opts.dead) {
      txt("×", { x: -4.2, y: -17, "font-size": 8, "font-weight": 900, fill: "#d93829" }, g);
      txt("×", { x: 1.2, y: -17, "font-size": 8, "font-weight": 900, fill: "#d93829" }, g);
      el("line", { x1: -3.5, y1: -13, x2: 3.5, y2: -13, stroke: bodyColor, "stroke-width": 1.6 }, g);
    } else {
      el("circle", { cx: -3.2, cy: -20.5, r: 1.4, fill: bodyColor }, g);
      el("circle", { cx: 3.2, cy: -20.5, r: 1.4, fill: bodyColor }, g);
      if (opts.worried) {
        el("circle", { cx: 0, cy: -14.5, r: 2.3, fill: "#181818" }, g);
      } else {
        el("path", { d: "M -3 -15 Q 0 -12 3 -15", fill: "none", stroke: bodyColor, "stroke-width": 1.6 }, g);
      }
    }

    // Extras
    if (opts.clown) {
      el("circle", { cx: -10, cy: -21, r: 4, fill: "#e63946", stroke: bodyColor, "stroke-width": 1.5 }, g);
      el("circle", { cx: 10, cy: -21, r: 4, fill: "#457b9d", stroke: bodyColor, "stroke-width": 1.5 }, g);
      el("circle", { cx: 0, cy: -17.5, r: 2.6, fill: "#d93829" }, g);
      el("polygon", { points: "-5,-8 0,-5 5,-8 5,-3 0,-5 -5,-3", fill: "#f4c430", stroke: bodyColor, "stroke-width": 1 }, g);
    }
    if (opts.hotdog) {
      el("rect", { x: -7, y: -35, width: 14, height: 8, rx: 2, fill: "#fff", stroke: bodyColor, "stroke-width": 1.8 }, g);
      el("rect", { x: 8, y: -4, width: 15, height: 6, rx: 3, fill: "#c26d2c", stroke: bodyColor, "stroke-width": 1.6 }, g);
      el("rect", { x: 9, y: -3, width: 13, height: 3.5, rx: 2, fill: "#f4c430" }, g);
    }
    if (opts.elderly) {
      el("path", { d: "M -8 -25 Q 0 -32 8 -25", fill: "#d1d5db", stroke: bodyColor, "stroke-width": 1.8 }, g);
      el("circle", { cx: -3.2, cy: -20.5, r: 2.8, fill: "none", stroke: bodyColor, "stroke-width": 1.2 }, g);
      el("circle", { cx: 3.2, cy: -20.5, r: 2.8, fill: "none", stroke: bodyColor, "stroke-width": 1.2 }, g);
      el("line", { x1: 11, y1: -1, x2: 11, y2: 24, stroke: "#8c6d53", "stroke-width": 2.4 }, g);
    }
    if (opts.enemy) {
      el("line", { x1: -6, y1: -24, x2: -1, y2: -22, stroke: "#d93829", "stroke-width": 2 }, g);
      el("line", { x1: 6, y1: -24, x2: 1, y2: -22, stroke: "#d93829", "stroke-width": 2 }, g);
      el("path", { d: "M -6 -29 L -3 -33 L 0 -29 L 3 -33 L 6 -29", fill: "#d93829" }, g);
    }
    if (opts.traveler) {
      el("rect", { x: -8, y: -23, width: 16, height: 5, rx: 1.5, fill: "#38bdf8", stroke: bodyColor, "stroke-width": 1.6 }, g);
      el("line", { x1: 0, y1: -29, x2: 0, y2: -36, stroke: bodyColor, "stroke-width": 1.8 }, g);
      el("circle", { cx: 0, cy: -37, r: 2.5, fill: "#f4c430", stroke: bodyColor, "stroke-width": 1.3 }, g);
    }
    if (opts.influencer) {
      el("line", { x1: 10, y1: 0, x2: 19, y2: -15, stroke: bodyColor, "stroke-width": 2 }, g);
      el("rect", { x: 16, y: -22, width: 7, height: 10, rx: 1.5, fill: "#38bdf8", stroke: bodyColor, "stroke-width": 1.5 }, g);
    }
    if (opts.scientist) {
      el("circle", { cx: -3.2, cy: -20.5, r: 2.8, fill: "#fff", stroke: bodyColor, "stroke-width": 1.3 }, g);
      el("circle", { cx: 3.2, cy: -20.5, r: 2.8, fill: "#fff", stroke: bodyColor, "stroke-width": 1.3 }, g);
      el("rect", { x: 10, y: -14, width: 10, height: 10, fill: "#fef08a", stroke: bodyColor, "stroke-width": 1.4 }, g);
    }
    if (opts.you) {
      el("polygon", { points: "0,-33 -6,-42 6,-42", fill: "#d93829", stroke: bodyColor, "stroke-width": 1.4 }, g);
    }
    if (opts.friend) {
      el("path", { d: "M 0 -37 C -3 -43 -11 -40 -7 -32 L 0 -26 L 7 -32 C 11 -40 3 -43 0 -37 Z", fill: "#ef4444", stroke: bodyColor, "stroke-width": 1.4 }, g);
    }
    return g;
  }

  /* Special creature/prop sprites */
  function drawCat(parent, x, y) {
    const g = el("g", { transform: `translate(${x},${y})` }, parent);
    el("path", { d: "M 14 14 Q 26 6 22 -4", fill: "none", stroke: "#f59e0b", "stroke-width": 4, "stroke-linecap": "round" }, g);
    el("ellipse", { cx: 0, cy: 10, rx: 14, ry: 10, fill: "#fbbf24", stroke: "#181818", "stroke-width": 2.4 }, g);
    el("circle", { cx: -6, cy: -5, r: 10, fill: "#fbbf24", stroke: "#181818", "stroke-width": 2.4 }, g);
    el("polygon", { points: "-14,-10 -12,-22 -5,-14", fill: "#fbbf24", stroke: "#181818", "stroke-width": 2.2 }, g);
    el("polygon", { points: "-2,-13 4,-22 5,-10", fill: "#fbbf24", stroke: "#181818", "stroke-width": 2.2 }, g);
    el("circle", { cx: -9, cy: -6, r: 1.6, fill: "#181818" }, g);
    el("circle", { cx: -3, cy: -6, r: 1.6, fill: "#181818" }, g);
    el("line", { x1: -16, y1: -3, x2: -24, y2: -5, stroke: "#181818", "stroke-width": 1.4 }, g);
    el("line", { x1: -16, y1: -1, x2: -24, y2: 1, stroke: "#181818", "stroke-width": 1.4 }, g);
    el("line", { x1: 4, y1: -3, x2: 12, y2: -5, stroke: "#181818", "stroke-width": 1.4 }, g);
    return g;
  }

  function drawDog(parent, x, y) {
    const g = el("g", { transform: `translate(${x},${y})` }, parent);
    el("path", { d: "M 12 8 Q 22 2 18 -6", fill: "none", stroke: "#d9a05b", "stroke-width": 3.5, "stroke-linecap": "round" }, g);
    el("ellipse", { cx: 0, cy: 10, rx: 14, ry: 9, fill: "#eab676", stroke: "#181818", "stroke-width": 2.2 }, g);
    el("circle", { cx: -9, cy: -4, r: 9.5, fill: "#eab676", stroke: "#181818", "stroke-width": 2.2 }, g);
    el("ellipse", { cx: -17, cy: -3, rx: 3.5, ry: 7, fill: "#c68b44", stroke: "#181818", "stroke-width": 1.8 }, g);
    el("ellipse", { cx: -1, cy: -3, rx: 3.5, ry: 7, fill: "#c68b44", stroke: "#181818", "stroke-width": 1.8 }, g);
    el("circle", { cx: -12, cy: -5, r: 1.5, fill: "#181818" }, g);
    el("circle", { cx: -6, cy: -5, r: 1.5, fill: "#181818" }, g);
    el("circle", { cx: -9, cy: -1, r: 2, fill: "#181818" }, g);
    el("path", { d: "M -10 1 L -8 5", stroke: "#ef4444", "stroke-width": 2.4, "stroke-linecap": "round" }, g);
    return g;
  }

  function drawLobster(parent, x, y) {
    const g = el("g", { transform: `translate(${x},${y})` }, parent);
    el("ellipse", { cx: 0, cy: 8, rx: 11, ry: 6, fill: "#e63946", stroke: "#181818", "stroke-width": 2 }, g);
    el("path", { d: "M 10 8 L 17 3 L 17 13 Z", fill: "#e63946", stroke: "#181818", "stroke-width": 1.8 }, g);
    el("circle", { cx: -13, cy: 3, r: 4.5, fill: "#e63946", stroke: "#181818", "stroke-width": 1.8 }, g);
    el("circle", { cx: -13, cy: 13, r: 4.5, fill: "#e63946", stroke: "#181818", "stroke-width": 1.8 }, g);
    el("circle", { cx: -7, cy: 4, r: 1.2, fill: "#181818" }, g);
    el("circle", { cx: -7, cy: 11, r: 1.2, fill: "#181818" }, g);
    return g;
  }

  function drawRobot(parent, x, y) {
    const g = el("g", { transform: `translate(${x},${y})` }, parent);
    el("line", { x1: 0, y1: -28, x2: 0, y2: -36, stroke: "#181818", "stroke-width": 2 }, g);
    el("circle", { cx: 0, cy: -38, r: 2.5, fill: "#38bdf8", stroke: "#181818", "stroke-width": 1.4 }, g);
    el("rect", { x: -10, y: -28, width: 20, height: 15, rx: 3, fill: "#cbd5e1", stroke: "#181818", "stroke-width": 2.2 }, g);
    el("rect", { x: -6, y: -24, width: 4, height: 4, fill: "#0ea5e9" }, g);
    el("rect", { x: 2, y: -24, width: 4, height: 4, fill: "#0ea5e9" }, g);
    el("rect", { x: -9, y: -11, width: 18, height: 20, rx: 2, fill: "#94a3b8", stroke: "#181818", "stroke-width": 2.2 }, g);
    el("line", { x1: -5, y1: 9, x2: -5, y2: 22, stroke: "#181818", "stroke-width": 3 }, g);
    el("line", { x1: 5, y1: 9, x2: 5, y2: 22, stroke: "#181818", "stroke-width": 3 }, g);
    return g;
  }

  function drawBaby(parent, x, y) {
    const g = el("g", { transform: `translate(${x},${y})` }, parent);
    el("ellipse", { cx: 0, cy: 10, rx: 11, ry: 8, fill: "#bfdbfe", stroke: "#181818", "stroke-width": 2.3 }, g);
    el("circle", { cx: 0, cy: -4, r: 9, fill: "#fff7ed", stroke: "#181818", "stroke-width": 2.3 }, g);
    el("circle", { cx: -3, cy: -5, r: 1.4, fill: "#181818" }, g);
    el("circle", { cx: 3, cy: -5, r: 1.4, fill: "#181818" }, g);
    el("circle", { cx: 0, cy: -1, r: 2.3, fill: "#60a5fa", stroke: "#181818", "stroke-width": 1.2 }, g);
    return g;
  }

  function drawTag(parent, x, y, textStr, bg) {
    const w = Math.max(58, textStr.length * 7.8 + 16);
    const g = el("g", {}, parent);
    el(
      "rect",
      {
        x: x - w / 2,
        y: y - 12,
        width: w,
        height: 22,
        rx: 6,
        fill: bg || "#fff",
        stroke: "#181818",
        "stroke-width": 2,
      },
      g
    );
    txt(textStr, { x, y: y + 3, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "#181818" }, g);
  }

  /* Populate either top or bottom track occupants */
  function drawOccupants(parent, spec, yCenter, layerId) {
    const g = el("g", { id: layerId }, parent);
    const baseX = 695;

    switch (spec.type) {
      case "people": {
        const n = spec.count || 1;
        const startX = n === 1 ? baseX : baseX - (n - 1) * 20;
        for (let i = 0; i < n; i++) {
          drawStickPerson(g, startX + i * 40, yCenter - 6, { worried: true, armsUp: i % 2 === 0 });
        }
        if (spec.tag) drawTag(g, baseX, yCenter - 58, spec.tag, "#fef08a");
        break;
      }
      case "sleepers": {
        const n = spec.count || 5;
        for (let i = 0; i < n; i++) {
          drawStickPerson(g, 585 + i * 56, yCenter - 2, { lying: true, scale: 0.9 });
        }
        drawTag(g, 700, yCenter - 40, spec.tag || "Zzz...", "#e0f2fe");
        break;
      }
      case "you":
        drawStickPerson(g, baseX, yCenter - 6, { you: true, worried: true, armsUp: true, headFill: "#fef3c7" });
        drawTag(g, baseX, yCenter - 64, spec.label || "YOU", "#fde047");
        break;
      case "friend":
        drawStickPerson(g, baseX, yCenter - 6, { friend: true, worried: true, armsUp: true });
        drawTag(g, baseX, yCenter - 64, spec.label || "BEST FRIEND", "#fecaca");
        break;
      case "enemy":
        drawStickPerson(g, baseX, yCenter - 6, { enemy: true, worried: true });
        drawTag(g, baseX, yCenter - 60, spec.label || "ENEMY", "#fca5a5");
        break;
      case "traveler":
        drawStickPerson(g, baseX, yCenter - 6, { traveler: true, worried: true, coat: "#e0f2fe" });
        drawTag(g, baseX, yCenter - 64, spec.label || "2045", "#bae6fd");
        break;
      case "scientist":
        drawStickPerson(g, baseX, yCenter - 6, { scientist: true, worried: true, coat: "#ffffff" });
        drawTag(g, baseX, yCenter - 60, spec.label || "SCIENTIST", "#dcfce7");
        break;
      case "influencer":
        drawStickPerson(g, baseX, yCenter - 6, { influencer: true, worried: false, armsUp: false });
        drawTag(g, baseX, yCenter - 60, spec.label || "FILMING!", "#fbcfe8");
        break;
      case "baby":
        drawBaby(g, baseX, yCenter + 2);
        drawTag(g, baseX, yCenter - 36, spec.label || "BABY", "#dbeafe");
        break;
      case "elderly": {
        const n = spec.count || 5;
        for (let i = 0; i < n; i++) {
          drawStickPerson(g, baseX - (n - 1) * 20 + i * 40, yCenter - 6, { elderly: true, worried: true });
        }
        break;
      }
      case "clown": {
        const n = spec.count || 5;
        for (let i = 0; i < n; i++) {
          drawStickPerson(g, baseX - (n - 1) * 20 + i * 40, yCenter - 6, { clown: true, worried: true });
        }
        break;
      }
      case "hotdog": {
        const n = spec.count || 5;
        for (let i = 0; i < n; i++) {
          drawStickPerson(g, baseX - (n - 1) * 20 + i * 40, yCenter - 6, { hotdog: true, worried: true });
        }
        break;
      }
      case "cat":
        drawCat(g, baseX, yCenter - 2);
        drawTag(g, baseX, yCenter - 40, "1 CAT", "#fef3c7");
        break;
      case "dog": {
        const n = spec.count || 5;
        for (let i = 0; i < n; i++) {
          drawDog(g, 608 + i * 46, yCenter - 2);
        }
        drawTag(g, baseX, yCenter - 40, "5 GOOD BOYS", "#fef3c7");
        break;
      }
      case "lobster": {
        const n = spec.count || 5;
        for (let i = 0; i < n; i++) {
          drawLobster(g, 605 + i * 46, yCenter - 4);
        }
        drawTag(g, baseX, yCenter - 36, "5 LOBSTERS", "#fee2e2");
        break;
      }
      case "robot": {
        const n = spec.count || 5;
        for (let i = 0; i < n; i++) {
          drawRobot(g, baseX - (n - 1) * 20 + i * 40, yCenter - 4);
        }
        break;
      }
      case "patient": {
        const n = spec.count || 5;
        for (let i = 0; i < n; i++) {
          const px = 602 + i * 46;
          el("rect", { x: px - 14, y: yCenter + 2, width: 28, height: 14, rx: 3, fill: "#e0f2fe", stroke: "#181818", "stroke-width": 2 }, g);
          el("circle", { cx: px - 6, cy: yCenter - 2, r: 6.5, fill: "#fff", stroke: "#181818", "stroke-width": 2 }, g);
          el("line", { x1: px + 4, y1: yCenter - 8, x2: px + 10, y2: yCenter - 8, stroke: "#d93829", "stroke-width": 2.4 }, g);
          el("line", { x1: px + 7, y1: yCenter - 11, x2: px + 7, y2: yCenter - 5, stroke: "#d93829", "stroke-width": 2.4 }, g);
        }
        drawTag(g, baseX, yCenter - 36, "5 PATIENTS", "#fee2e2");
        break;
      }
      case "future": {
        for (let i = 0; i < 5; i++) {
          const sg = drawStickPerson(g, 610 + i * 40, yCenter - 6, { color: "#2563eb", headFill: "#dbeafe", rope: false });
          sg.setAttribute("opacity", "0.72");
        }
        drawTag(g, baseX, yCenter - 58, spec.tag || "× 20 (FUTURE)", "#dbeafe");
        break;
      }
      case "cash": {
        const bag = el("g", { transform: `translate(${baseX},${yCenter - 8})` }, g);
        el("path", { d: "M -24 22 C -32 0 -18 -14 -8 -14 L 8 -14 C 18 -14 32 0 24 22 Z", fill: "#22c55e", stroke: "#181818", "stroke-width": 2.8 }, bag);
        el("path", { d: "M -12 -14 L -16 -24 L 0 -18 L 16 -24 L 12 -14 Z", fill: "#16a34a", stroke: "#181818", "stroke-width": 2.4 }, bag);
        txt("$", { x: 0, y: 12, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "#fff", stroke: "#181818", "stroke-width": 1.2 }, bag);
        drawTag(g, baseX, yCenter - 50, spec.label || "LIFE SAVINGS", "#bbf7d0");
        break;
      }
      case "painting": {
        const p = el("g", { transform: `translate(${baseX},${yCenter - 12})` }, g);
        el("rect", { x: -24, y: -30, width: 48, height: 60, rx: 3, fill: "#f4c430", stroke: "#181818", "stroke-width": 3 }, p);
        el("rect", { x: -17, y: -23, width: 34, height: 46, fill: "#365314", stroke: "#181818", "stroke-width": 2 }, p);
        // Tiny Mona Lisa silhouette
        el("path", { d: "M -10 23 Q 0 -12 10 23 Z", fill: "#1f2937" }, p);
        el("circle", { cx: 0, cy: -5, r: 7.5, fill: "#fde68a", stroke: "#181818", "stroke-width": 1.4 }, p);
        el("path", { d: "M -2.5 -3 Q 0 -1 2.5 -3", fill: "none", stroke: "#181818", "stroke-width": 1.2 }, p);
        drawTag(g, baseX, yCenter - 58, spec.label || "MONA LISA", "#fef08a");
        break;
      }
      case "wall": {
        const w = el("g", { transform: `translate(${baseX + 20},${yCenter - 8})` }, g);
        el("rect", { x: -28, y: -38, width: 56, height: 68, fill: "#c2410c", stroke: "#181818", "stroke-width": 3 }, w);
        for (let r = -26; r < 28; r += 13) {
          el("line", { x1: -28, y1: r, x2: 28, y2: r, stroke: "#181818", "stroke-width": 1.8 }, w);
          const off = (r / 13) % 2 === 0 ? 0 : 12;
          el("line", { x1: -10 + off, y1: r, x2: -10 + off, y2: r + 13, stroke: "#181818", "stroke-width": 1.8 }, w);
          el("line", { x1: 12 + off - 12, y1: r, x2: 12 + off - 12, y2: r + 13, stroke: "#181818", "stroke-width": 1.8 }, w);
        }
        drawTag(g, baseX + 20, yCenter - 62, "CO₂ WALL", "#fed7aa");
        break;
      }
      case "buffer": {
        const b = el("g", { transform: `translate(${baseX},${yCenter - 6})` }, g);
        el("circle", { cx: 0, cy: 0, r: 22, fill: "#fff", stroke: "#d1d5db", "stroke-width": 5 }, b);
        const arc = el("path", { d: "M 0 -22 A 22 22 0 0 1 20 8", fill: "none", stroke: "#2563eb", "stroke-width": 5, "stroke-linecap": "round" }, b);
        el("animateTransform", { attributeName: "transform", type: "rotate", from: "0 0 0", to: "360 0 0", dur: "1.1s", repeatCount: "indefinite" }, arc);
        drawTag(g, baseX, yCenter - 44, "BUFFERING...", "#dbeafe");
        break;
      }
      case "mystery": {
        const m = el("g", { transform: `translate(${baseX},${yCenter - 10})`, class: "bob-slow" }, g);
        el("rect", { x: -30, y: -26, width: 60, height: 54, rx: 4, fill: "#d6b086", stroke: "#181818", "stroke-width": 3 }, m);
        el("line", { x1: -30, y1: -8, x2: 30, y2: -8, stroke: "#181818", "stroke-width": 2.4 }, m);
        txt("?", { x: 0, y: 20, "text-anchor": "middle", "font-size": 32, "font-weight": 900, fill: "#181818" }, m);
        drawTag(g, baseX, yCenter - 52, "50% EMPTY?", "#fef08a");
        break;
      }
      case "placeholder": {
        el("rect", { x: baseX - 54, y: yCenter - 26, width: 108, height: 48, rx: 6, fill: "#eff6ff", stroke: "#2563eb", "stroke-width": 2.6, "stroke-dasharray": "6 5" }, g);
        txt("<div></div>", { x: baseX, y: yCenter + 3, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#1d4ed8", "font-family": "monospace" }, g);
        break;
      }
      case "npc": {
        const quotes = ["HELLO", "SVG?", "HELP", "WAIT", "0101"];
        for (let i = 0; i < 5; i++) {
          const px = 602 + i * 48;
          drawStickPerson(g, px, yCenter - 6, { armsUp: true, worried: true });
          txt(quotes[i], { x: px, y: yCenter - 40 - (i % 2) * 12, "text-anchor": "middle", "font-size": 9, "font-weight": 900, fill: "#d93829" }, g);
        }
        break;
      }
      case "infinite": {
        for (let i = 0; i < 12; i++) {
          const sg = drawStickPerson(g, 588 + i * 26, yCenter - 6, { scale: Math.max(0.55, 0.95 - i * 0.03), worried: true });
          sg.setAttribute("opacity", String(Math.max(0.22, 1 - i * 0.07)));
        }
        drawTag(g, 710, yCenter - 54, "∞ INFINITE PEOPLE →", "#fca5a5");
        break;
      }
      case "finish": {
        const fg = el("g", { transform: `translate(${baseX + 20},${yCenter - 8})` }, g);
        el("line", { x1: -28, y1: 30, x2: -28, y2: -34, stroke: "#181818", "stroke-width": 4 }, fg);
        el("rect", { x: -26, y: -32, width: 66, height: 28, rx: 4, fill: spec.label === "SOLVE IT" ? "#22c55e" : "#d93829", stroke: "#181818", "stroke-width": 2.4 }, fg);
        txt(spec.label || "END", { x: 7, y: -14, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "#fff" }, fg);
        break;
      }
      case "empty":
      default: {
        if (spec.label) {
          drawTag(g, baseX, yCenter - 26, spec.label, "#dcfce7");
        }
        break;
      }
    }
    return g;
  }

  /* Operator + Lever */
  function drawOperator(svg, leverPulled, prop, onLeverClick) {
    const g = el("g", { id: "operatorGroup" }, svg);

    // Little switch stand box
    el("rect", { x: 312, y: 214, width: 30, height: 26, rx: 4, fill: "#475569", stroke: "#181818", "stroke-width": 2.4 }, g);
    el("circle", { cx: 327, cy: 227, r: 5, fill: "#f4c430", stroke: "#181818", "stroke-width": 2 }, g);

    // Lever arm (animated group)
    const leverG = el(
      "g",
      {
        id: "leverArm",
        transform: `translate(327, 224) rotate(${leverPulled ? 42 : -36})`,
      },
      g
    );
    el("line", { x1: 0, y1: 0, x2: 0, y2: -44, stroke: "#181818", "stroke-width": 5, "stroke-linecap": "round" }, leverG);
    el("circle", { cx: 0, cy: -46, r: 8, fill: "#d93829", stroke: "#181818", "stroke-width": 2.4 }, leverG);

    // Clickable hitbox over lever
    const hit = el(
      "rect",
      { x: 280, y: 155, width: 92, height: 92, fill: "transparent", class: "lever-hitbox" },
      g
    );
    if (onLeverClick) {
      hit.addEventListener("click", onLeverClick);
    }

    // Operator stick figure
    drawStickPerson(g, 282, 206, { rope: false, armsUp: false, scale: 1.08 });

    // Optional billionaire briefcase prop (Level 6)
    if (prop === "bribe") {
      const bg = el("g", { transform: "translate(230, 178)" }, g);
      el("rect", { x: -24, y: -14, width: 48, height: 28, rx: 4, fill: "#22c55e", stroke: "#181818", "stroke-width": 2.4 }, bg);
      txt("$500K", { x: 0, y: 5, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "#fff" }, bg);
      el("path", { d: "M 24 0 L 38 6", stroke: "#181818", "stroke-width": 2, "stroke-dasharray": "3 3" }, bg);
    }
  }

  /* Classic Red Trolley Sprite */
  function createTrolley(svg, burning) {
    const g = el("g", { id: "trolleyCar" }, svg);

    // Optional flames behind trolley
    if (burning) {
      const f = el("g", { class: "flame-flicker", transform: "translate(-10,-16)" }, g);
      el("path", { d: "M -34 -8 C -44 -28 -26 -42 -12 -30 C -4 -52 16 -46 16 -24 C 30 -34 38 -14 26 -2 Z", fill: "#f97316", stroke: "#181818", "stroke-width": 2 }, f);
      el("path", { d: "M -20 -8 C -26 -22 -12 -30 -4 -20 C 2 -36 14 -30 12 -14 Z", fill: "#fde047" }, f);
    }

    // Overhead pantograph arm
    el("line", { x1: 0, y1: -50, x2: -6, y2: -66, stroke: "#181818", "stroke-width": 3, "stroke-linecap": "round" }, g);
    el("line", { x1: -20, y1: -66, x2: 8, y2: -66, stroke: "#181818", "stroke-width": 3.5, "stroke-linecap": "round" }, g);

    // Wheels
    el("circle", { cx: -28, cy: -8, r: 8.5, fill: "#262626", stroke: "#111", "stroke-width": 2 }, g);
    el("circle", { cx: -28, cy: -8, r: 3, fill: "#d4d4d4" }, g);
    el("circle", { cx: 28, cy: -8, r: 8.5, fill: "#262626", stroke: "#111", "stroke-width": 2 }, g);
    el("circle", { cx: 28, cy: -8, r: 3, fill: "#d4d4d4" }, g);

    // Main body
    el("rect", { x: -46, y: -48, width: 92, height: 38, rx: 7, fill: "#d93829", stroke: "#181818", "stroke-width": 3 }, g);
    // Gold stripe
    el("rect", { x: -44, y: -22, width: 88, height: 7, fill: "#f4c430", stroke: "#181818", "stroke-width": 1.6 }, g);
    // Roof cap
    el("path", { d: "M -42 -48 Q 0 -58 42 -48 Z", fill: "#a92519", stroke: "#181818", "stroke-width": 2.4 }, g);
    // Windows
    [-34, -12, 10, 28].forEach((wx, idx) => {
      el(
        "rect",
        {
          x: wx,
          y: -41,
          width: idx === 3 ? 11 : 16,
          height: 15,
          rx: 2.5,
          fill: "#fef9c3",
          stroke: "#181818",
          "stroke-width": 2,
        },
        g
      );
    });
    // Headlight
    el("circle", { cx: 45, cy: -22, r: 4.5, fill: "#fde047", stroke: "#181818", "stroke-width": 1.8 }, g);

    // Speed lines behind
    el("line", { x1: -54, y1: -36, x2: -70, y2: -36, stroke: "#9ca3af", "stroke-width": 2.4, "stroke-linecap": "round" }, g);
    el("line", { x1: -54, y1: -26, x2: -64, y2: -26, stroke: "#9ca3af", "stroke-width": 2.4, "stroke-linecap": "round" }, g);

    return g;
  }

  function spawnFX(svg, x, y, kind) {
    const g = el("g", { id: "fxLayer" }, svg);
    if (kind === "explosion") {
      // Comic starburst
      const pts = [];
      for (let i = 0; i < 16; i++) {
        const ang = (i * Math.PI) / 8;
        const r = i % 2 === 0 ? 64 : 30;
        pts.push(`${(x + Math.cos(ang) * r).toFixed(1)},${(y + Math.sin(ang) * r).toFixed(1)}`);
      }
      el("polygon", { points: pts.join(" "), fill: "#f97316", stroke: "#181818", "stroke-width": 3 }, g);
      txt("BOOM!", { x, y: y + 7, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "#fef08a", stroke: "#181818", "stroke-width": 1.2 }, g);
    } else if (kind === "cash") {
      for (let i = 0; i < 10; i++) {
        const dx = (Math.random() - 0.5) * 140;
        const dy = -15 - Math.random() * 65;
        const bill = el("g", { transform: `translate(${x + dx},${y + dy}) rotate(${Math.random() * 70 - 35})` }, g);
        el("rect", { x: -12, y: -6, width: 24, height: 12, rx: 2, fill: "#22c55e", stroke: "#181818", "stroke-width": 1.6 }, bill);
        txt("$", { x: 0, y: 4, "text-anchor": "middle", "font-size": 10, "font-weight": 900, fill: "#fff" }, bill);
      }
    } else if (kind === "safe") {
      txt("✨ SAFE! ✨", { x, y: y - 34, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#16a34a" }, g);
    } else {
      // Cartoon red splatter dots & stars
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const dist = 16 + Math.random() * 34;
        el(
          "circle",
          {
            cx: (x + Math.cos(ang) * dist).toFixed(1),
            cy: (y + Math.sin(ang) * dist * 0.65).toFixed(1),
            r: (3 + Math.random() * 5).toFixed(1),
            fill: kind === "glitch" ? "#3b82f6" : kind === "shatter" ? "#f4c430" : "#d93829",
            stroke: "#181818",
            "stroke-width": 1.2,
          },
          g
        );
      }
    }
    return g;
  }

  let activeRaf = null;
  let sceneRefs = null;

  function stopAnim() {
    if (activeRaf) {
      cancelAnimationFrame(activeRaf);
      activeRaf = null;
    }
  }

  function renderProblem(svg, problem, onLeverClick) {
    stopAnim();
    svg.innerHTML = "";
    drawBackdrop(svg);

    const isLoop = problem.scene.mode === "loop";
    let highlights = null;

    if (isLoop) {
      drawLoopTracks(svg);
      drawOperator(svg, false, null, onLeverClick);
    } else {
      highlights = drawSplitTracks(svg, null);
      drawOccupants(svg, problem.scene.top, 148, "topOccupants");
      drawOccupants(svg, problem.scene.bottom, 296, "bottomOccupants");
      drawOperator(svg, false, problem.scene.operatorProp, onLeverClick);
    }

    const trolley = createTrolley(svg, problem.isBurning);
    const startPt = isLoop ? { x: 145, y: 228, angle: 0 } : pointOnBottom(0.06);
    trolley.setAttribute("transform", `translate(${startPt.x},${startPt.y}) rotate(${startPt.angle})`);

    sceneRefs = { svg, problem, highlights, trolley, isLoop };
  }

  function setPreview(mode) {
    if (!sceneRefs || !sceneRefs.highlights) return;
    sceneRefs.highlights.topHi.setAttribute("opacity", mode === "pull" ? "0.55" : "0");
    sceneRefs.highlights.botHi.setAttribute("opacity", mode === "nothing" ? "0.42" : "0");
  }

  function animateLever(pulled) {
    const arm = document.getElementById("leverArm");
    if (!arm) return;
    const start = performance.now();
    const from = -36;
    const to = pulled ? 42 : -36;
    if (from === to) return;
    function step(now) {
      const p = Math.min(1, (now - start) / 180);
      const ease = 1 - Math.pow(1 - p, 3);
      arm.setAttribute("transform", `translate(327, 224) rotate(${from + (to - from) * ease})`);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function animateOutcome(choice, outcome, onDone) {
    if (!sceneRefs) {
      if (onDone) onDone();
      return;
    }
    stopAnim();
    setPreview(null);

    const { svg, problem, trolley, isLoop } = sceneRefs;
    const pulled = choice === "pull";
    const oldFx = svg.querySelector("#fxLayer");
    if (oldFx) oldFx.remove();

    if (pulled) {
      animateLever(true);
    }

    const dur = isLoop && !pulled ? 1800 : problem.isDrift && pulled ? 1450 : 1180;
    const t0 = performance.now();
    let fxShown = false;

    function tick(now) {
      const p = Math.min(1, (now - t0) / dur);
      // Slight ease-in acceleration
      const eased = p * (0.45 + 0.55 * p);

      if (isLoop) {
        if (pulled) {
          // Charge forward into loop entrance and detonate
          const u = Math.min(1, eased * 1.1);
          const pos = u < 0.55 ? { x: 145 + (u / 0.55) * 290, y: 228, angle: 0 } : pointOnLoop((u - 0.55) * 0.65);
          trolley.setAttribute("transform", `translate(${pos.x},${pos.y}) rotate(${pos.angle})`);
          if (p > 0.72 && !fxShown) {
            fxShown = true;
            trolley.setAttribute("opacity", "0.25");
            spawnFX(svg, pos.x, pos.y - 16, "explosion");
          }
        } else {
          // Spin happily around the eternal loop
          const pos = p < 0.25
            ? { x: 145 + (p / 0.25) * 280, y: 228, angle: 0 }
            : pointOnLoop(((p - 0.25) / 0.75) * 1.35);
          trolley.setAttribute("transform", `translate(${pos.x},${pos.y}) rotate(${pos.angle})`);
        }
      } else if (problem.isDrift && pulled) {
        // Multi-track drift: front wheels on top track, rear on bottom!
        const x = 128 + eased * 670;
        const driftPhase = Math.max(0, Math.min(1, (eased - 0.25) / 0.3));
        const y = 296 - driftPhase * 74;
        const angle = -driftPhase * 52;
        trolley.setAttribute("transform", `translate(${x},${y}) rotate(${angle}) scale(1.18, 1.45)`);
        if (p > 0.68 && !fxShown) {
          fxShown = true;
          const topOcc = svg.querySelector("#topOccupants");
          const botOcc = svg.querySelector("#bottomOccupants");
          if (topOcc) topOcc.setAttribute("opacity", "0.25");
          if (botOcc) botOcc.setAttribute("opacity", "0.25");
          spawnFX(svg, 695, 148, "splat");
          spawnFX(svg, 695, 296, "splat");
        }
      } else {
        const pt = pulled ? pointOnTop(0.06 + eased * 0.88) : pointOnBottom(0.06 + eased * 0.88);
        const bounce = Math.sin(p * 34) * 1.6;
        trolley.setAttribute("transform", `translate(${pt.x},${pt.y + bounce}) rotate(${pt.angle})`);

        if (p > 0.72 && !fxShown) {
          fxShown = true;
          const targetSel = pulled ? "#topOccupants" : "#bottomOccupants";
          const occ = svg.querySelector(targetSel);
          const fxY = pulled ? 148 : 296;
          if (outcome.kills > 0 || outcome.sfx === "shatter" || outcome.sfx === "explosion" || outcome.sfx === "cash") {
            if (occ && outcome.sfx !== "safe") occ.setAttribute("opacity", "0.22");
            spawnFX(svg, 695, fxY - 10, outcome.sfx);
          } else {
            spawnFX(svg, 695, fxY - 10, "safe");
          }
        }
      }

      if (p < 1) {
        activeRaf = requestAnimationFrame(tick);
      } else {
        activeRaf = null;
        if (onDone) onDone();
      }
    }

    activeRaf = requestAnimationFrame(tick);
  }

  /* Compact decorative SVG for the intro screen */
  function renderIntroArt(container) {
    const svg = el("svg", { viewBox: "0 0 620 200", role: "img", "aria-label": "Animated trolley illustration" }, null);
    drawRailPair(svg, "M 10 132 L 610 132", "M 10 154 L 610 154");
    drawRailPair(svg, "M 220 132 C 310 132 325 58 415 58 L 610 58", "M 220 154 C 325 154 335 80 415 80 L 610 80");
    drawStickPerson(svg, 480, 56, { worried: true, armsUp: true });
    for (let i = 0; i < 5; i++) {
      drawStickPerson(svg, 445 + i * 32, 130, { worried: true, scale: 0.9, armsUp: i % 2 === 0 });
    }
    const tr = createTrolley(svg, false);
    tr.setAttribute("transform", "translate(120, 142) scale(0.95)");
    el("animateTransform", {
      attributeName: "transform",
      type: "translate",
      values: "110 142; 130 142; 110 142",
      dur: "2.4s",
      repeatCount: "indefinite",
    }, tr);
    // Cute lever
    el("line", { x1: 215, y1: 112, x2: 198, y2: 74, stroke: "#181818", "stroke-width": 4, "stroke-linecap": "round" }, svg);
    el("circle", { cx: 198, cy: 72, r: 7, fill: "#d93829", stroke: "#181818", "stroke-width": 2 }, svg);
    drawStickPerson(svg, 178, 102, { rope: false, scale: 0.95 });

    container.innerHTML = "";
    container.appendChild(svg);
  }

  return {
    renderIntroArt,
    renderProblem,
    setPreview,
    animateOutcome,
    stopAnim,
  };
})();
