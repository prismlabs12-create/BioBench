(() => {
    const canvas = document.getElementById("bio-canvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    // Dedicated tool pages use their own scientific scene renderer.
    if (window.BIOBENCH_TOOL) {
        canvas.style.opacity = "0.34";
        canvas.style.mixBlendMode = "normal";
        return;
    }

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const FPS = 30;
    const FRAME_TIME = 1000 / FPS;
    const TAU = Math.PI * 2;

    const COLORS = {
        violet: "#9875FF",
        cyan: "#48E5E8",
        coral: "#FF777F",
        amber: "#FFCA78",
        ice: "#F1EEFF"
    };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let elapsed = 0;
    let lastFrame = 0;
    let accumulator = 0;
    let branches = [];
    let spores = [];
    let organisms = [];
    let pulses = [];
    let pointer = {
        x: -1000,
        y: -1000,
        strength: 0
    };

    const random = (min, max) =>
        min + Math.random() * (max - min);

    const clamp = (value, min, max) =>
        Math.max(min, Math.min(max, value));

    // Generate a branching fungal network.
    function grow(x, y, angle, length, depth, delay) {
        if (depth <= 0 || branches.length >= 240) return;

        const bend = random(-0.24, 0.24);
        const direction = angle + bend;

        const endX = x + Math.cos(direction) * length;
        const endY = y + Math.sin(direction) * length;

        const branch = {
            x1: x,
            y1: y,
            x2: endX,
            y2: endY,
            depth,
            delay,
            duration: random(3, 6),
            seed: random(0, TAU)
        };

        branches.push(branch);

        if (
            endX < -0.08 || endX > 1.08 ||
            endY < -0.08 || endY > 1.08
        ) return;

        const nextLength = length * random(0.69, 0.82);

        grow(
            endX, endY,
            direction - random(0.25, 0.48),
            nextLength, depth - 1,
            delay + random(0.5, 1.2)
        );

        if (Math.random() > 0.22) {
            grow(
                endX, endY,
                direction + random(0.25, 0.48),
                nextLength, depth - 1,
                delay + random(0.5, 1.2)
            );
        }
    }

    function createNetwork() {
        branches = [];

        grow(0.02, 0.20, 0.12, 0.20, 7, 0);
        grow(0.98, 0.76, 3.05, 0.20, 7, 1);
        grow(0.12, 1.02, -1.15, 0.18, 6, 2);
        grow(0.82, -0.02, 1.90, 0.18, 6, 3);
    }

    function createOrganisms() {
        organisms = Array.from({ length: 9 }, (_, i) => ({
            x: random(0.08, 0.92),
            y: random(0.08, 0.92),
            vx: random(-5, 5),
            vy: random(-4, 4),
            size: random(17, 29),
            phase: random(0, TAU),
            rotation: random(0, TAU),
            color: [
                COLORS.violet,
                COLORS.cyan,
                COLORS.coral,
                COLORS.amber
            ][i % 4],
            coords: new Float32Array(48)
        }));
    }

    function createSpores() {
        spores = Array.from({ length: 38 }, () => ({
            x: Math.random(),
            y: Math.random(),
            radius: random(0.8, 1.8),
            speed: random(2, 6),
            phase: random(0, TAU),
            color: Math.random() > 0.5
                ? COLORS.amber
                : COLORS.cyan
        }));
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);

        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);

        canvas.style.width = width + "px";
        canvas.style.height = height + "px";

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Dark microscopic atmosphere.
    function drawAtmosphere() {
        ctx.fillStyle = "#090817";
        ctx.fillRect(0, 0, width, height);

        const fields = [
            [0.12, 0.22, "#713BC0"],
            [0.88, 0.70, "#763D91"],
            [0.48, 0.48, "#174E83"]
        ];

        for (const [x, y, color] of fields) {
            const gradient = ctx.createRadialGradient(
                width * x,
                height * y,
                0,
                width * x,
                height * y,
                width * 0.48
            );

            gradient.addColorStop(0, color + "30");
            gradient.addColorStop(1, color + "00");

            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, width, height);
        }
    }

    // Draw the branching network as it grows.
    function drawNetwork() {
        ctx.lineCap = "round";

        for (const branch of branches) {
            const progress = clamp(
                (elapsed - branch.delay) / branch.duration,
                0, 1
            );

            if (progress <= 0) continue;

            const x1 = branch.x1 * width;
            const y1 = branch.y1 * height;

            const x2 = (
                branch.x1 +
                (branch.x2 - branch.x1) * progress
            ) * width;

            const y2 = (
                branch.y1 +
                (branch.y2 - branch.y1) * progress
            ) * height;

            const alpha = branch.depth > 4 ? 0.42 : 0.23;

            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);

            ctx.lineWidth = branch.depth > 4 ? 1.5 : 0.9;

            ctx.strokeStyle = branch.depth > 4
                ? `rgba(152,117,255,${alpha})`
                : `rgba(72,229,232,${alpha})`;

            ctx.stroke();
        }
    }

    // Nutrient-like signals travel along established branches.
    function drawNetworkSignals() {
        for (const branch of branches) {
            const progress = clamp(
                (elapsed - branch.delay) / branch.duration,
                0, 1
            );

            if (progress < 0.95) continue;

            const phase = (
                elapsed * 0.23 + branch.seed
            ) % 1;

            const x = (
                branch.x1 +
                (branch.x2 - branch.x1) * phase
            ) * width;

            const y = (
                branch.y1 +
                (branch.y2 - branch.y1) * phase
            ) * height;

            const glow = ctx.createRadialGradient(
                x, y, 0,
                x, y, 8
            );

            glow.addColorStop(0, "rgba(72,229,232,0.75)");
            glow.addColorStop(1, "rgba(72,229,232,0)");

            ctx.fillStyle = glow;
            ctx.fillRect(x - 8, y - 8, 16, 16);
        }
    }

    // Slowly deforming cell membranes.
    function drawOrganism(cell, dt) {
        cell.phase += dt * 0.65;
        cell.rotation += dt * 0.08;

        const px = cell.x * width;
        const py = cell.y * height;

        if (pointer.strength > 0.01) {
            const dx = pointer.x - px;
            const dy = pointer.y - py;
            const distance = Math.hypot(dx, dy);

            if (distance < 210 && distance > 1) {
                const force =
                    (1 - distance / 210) *
                    pointer.strength * 12;

                cell.vx += (dx / distance) * force;
                cell.vy += (dy / distance) * force;
            }
        }

        cell.vx += Math.sin(cell.phase * 0.7) * 0.15;
        cell.vy += Math.cos(cell.phase * 0.6) * 0.15;

        cell.vx *= 0.985;
        cell.vy *= 0.985;

        cell.x += cell.vx * dt / width;
        cell.y += cell.vy * dt / height;

        if (cell.x < 0.04 || cell.x > 0.96) cell.vx *= -1;
        if (cell.y < 0.05 || cell.y > 0.95) cell.vy *= -1;

        cell.x = clamp(cell.x, 0.04, 0.96);
        cell.y = clamp(cell.y, 0.05, 0.95);

        const count = 24;

        for (let i = 0; i < count; i++) {
            const angle = i / count * TAU;

            const wave =
                Math.sin(angle * 3 + cell.phase) * 0.15 +
                Math.sin(angle * 5 - cell.phase) * 0.08 +
                Math.cos(angle * 2 + cell.phase * 0.5) * 0.06;

            const radius = cell.size * (1 + wave);

            cell.coords[i * 2] = Math.cos(angle) * radius;
            cell.coords[i * 2 + 1] =
                Math.sin(angle) * radius * 0.82;
        }

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(cell.rotation);

        ctx.beginPath();

        for (let i = 0; i < count; i++) {
            const next = (i + 1) % count;

            const x1 = cell.coords[i * 2];
            const y1 = cell.coords[i * 2 + 1];

            const x2 = cell.coords[next * 2];
            const y2 = cell.coords[next * 2 + 1];

            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;

            if (i === 0) ctx.moveTo(mx, my);

            ctx.quadraticCurveTo(x1, y1, mx, my);
        }

        ctx.closePath();

        ctx.fillStyle = cell.color + "19";
        ctx.strokeStyle = cell.color;
        ctx.lineWidth = 1.4;

        ctx.fill();
        ctx.stroke();

        // Nucleus.
        ctx.beginPath();
        ctx.arc(
            Math.sin(cell.phase * 0.5) * 3,
            Math.cos(cell.phase * 0.4) * 3,
            cell.size * 0.22,
            0, TAU
        );

        ctx.fillStyle = cell.color + "75";
        ctx.fill();

        ctx.restore();
    }

    function drawSpores(dt) {
        for (const spore of spores) {
            spore.y -= spore.speed * dt / height;
            spore.x +=
                Math.sin(elapsed * 0.4 + spore.phase) * 0.00002;

            if (spore.y < -0.02) {
                spore.y = 1.02;
                spore.x = Math.random();
            }

            ctx.beginPath();
            ctx.arc(
                spore.x * width,
                spore.y * height,
                spore.radius,
                0, TAU
            );

            ctx.fillStyle = spore.color + "95";
            ctx.fill();
        }
    }

    // A touch creates a temporary local biological signal.
    function drawInteraction() {
        if (pointer.strength < 0.02) return;

        const radius = 35 + pointer.strength * 90;

        const glow = ctx.createRadialGradient(
            pointer.x, pointer.y, 0,
            pointer.x, pointer.y, radius
        );

        glow.addColorStop(0, "rgba(72,229,232,0.18)");
        glow.addColorStop(0.5, "rgba(152,117,255,0.07)");
        glow.addColorStop(1, "rgba(152,117,255,0)");

        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, radius, 0, TAU);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, radius * 0.55, 0, TAU);
        ctx.strokeStyle =
            `rgba(72,229,232,${pointer.strength * 0.45})`;
        ctx.lineWidth = 1;
        ctx.stroke();
    }

    function update(dt) {
        elapsed += dt;

        pointer.strength *= Math.pow(0.94, dt * 30);

        if (pointer.strength < 0.01) {
            pointer.strength = 0;
        }
    }

    function render(now) {
        if (document.hidden) {
            lastFrame = 0;
            requestAnimationFrame(render);
            return;
        }

        const delta = lastFrame
            ? Math.min(now - lastFrame, 50)
            : FRAME_TIME;

        lastFrame = now;
        accumulator += delta;

        if (accumulator < FRAME_TIME) {
            requestAnimationFrame(render);
            return;
        }

        const dt = Math.min(accumulator / 1000, 0.05);
        accumulator = 0;

        update(dt);

        ctx.clearRect(0, 0, width, height);

        drawAtmosphere();
        drawNetwork();
        drawNetworkSignals();

        for (const cell of organisms) {
            drawOrganism(cell, dt);
        }

        drawSpores(dt);
        drawInteraction();

        requestAnimationFrame(render);
    }

    function activatePointer(event) {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointer.strength = 1;
    }

    window.addEventListener("pointermove", event => {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointer.strength = Math.max(pointer.strength, 0.35);
    }, { passive: true });

    window.addEventListener("pointerdown", activatePointer, {
        passive: true
    });

    window.addEventListener("pointerleave", () => {
        pointer.strength = 0;
    }, { passive: true });

    window.addEventListener("blur", () => {
        pointer.strength = 0;
    });

    window.addEventListener("resize", resize, {
        passive: true
    });

    createNetwork();
    createOrganisms();
    createSpores();
    resize();

    if (reducedMotion) {
        elapsed = 40;
        drawAtmosphere();
        drawNetwork();

        for (const cell of organisms) {
            drawOrganism(cell, 0);
        }
    } else {
        requestAnimationFrame(render);
    }
})();
