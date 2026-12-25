(() => {
    const canvas = document.getElementById("bio-canvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = 0;
    let height = 0;
    let elapsed = 0;
    let previousTime = 0;

    const random = (a, b) => a + Math.random() * (b - a);

    // Slowly moving, amoeba-like organisms.
    const organisms = Array.from({ length: 13 }, (_, i) => ({
        x: random(0.08, 0.92),
        y: random(0.08, 0.92),
        vx: random(-5, 5),
        vy: random(-4, 4),
        size: random(10, 19),
        phase: random(0, Math.PI * 2),
        rotation: random(0, Math.PI * 2),
        rotationSpeed: random(-0.025, 0.025),
        color: ["#55D6B0", "#9B83D6", "#65BBD5"][i % 3]
    }));

    // Floating spores.
    const spores = Array.from({ length: 55 }, () => ({
        x: Math.random(),
        y: Math.random(),
        radius: random(0.8, 2.2),
        speed: random(2, 6),
        phase: random(0, 6.28)
    }));

    // Mycelium network: connected branching filaments.
    const hyphae = [];

    function grow(x, y, angle, length, depth, delay) {
        if (depth <= 0 || hyphae.length > 500) return;

        const bend = random(-0.23, 0.23);
        const direction = angle + bend;

        const endX = x + Math.cos(direction) * length;
        const endY = y + Math.sin(direction) * length;

        hyphae.push({
            x1: x, y1: y,
            x2: endX, y2: endY,
            depth,
            delay
        });

        if (endX < -0.1 || endX > 1.1 ||
            endY < -0.1 || endY > 1.1) return;

        const nextLength = length * random(0.69, 0.82);

        grow(
            endX, endY,
            direction - random(0.25, 0.6),
            nextLength, depth - 1, delay + random(0.4, 1.1)
        );

        if (Math.random() > 0.15) {
            grow(
                endX, endY,
                direction + random(0.25, 0.6),
                nextLength * random(0.75, 1),
                depth - 1, delay + random(0.4, 1.1)
            );
        }
    }

    grow(0.02, 0.25, 0.12, 0.19, 7, 0);
    grow(0.98, 0.78, 3.05, 0.19, 7, 1);
    grow(0.12, 1.02, -1.15, 0.17, 6, 2);
    grow(0.82, -0.02, 1.9, 0.17, 6, 3);

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = width * dpr;
        canvas.height = height * dpr;
        canvas.style.width = width + "px";
        canvas.style.height = height + "px";

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawAtmosphere() {
        const colors = [
            [0.12, 0.25, "#176B63"],
            [0.88, 0.72, "#7551A5"],
            [0.48, 0.48, "#123C45"]
        ];

        for (const [x, y, color] of colors) {
            const gradient = ctx.createRadialGradient(
                width * x, height * y, 0,
                width * x, height * y, width * 0.55
            );

            gradient.addColorStop(0, color + "35");
            gradient.addColorStop(1, color + "00");

            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, width, height);
        }
    }

    function drawMycelium() {
        for (const h of hyphae) {
            const growth = Math.max(
                0,
                Math.min(1, (elapsed - h.delay) / 18)
            );

            if (growth <= 0) continue;

            const x1 = h.x1 * width;
            const y1 = h.y1 * height;
            const x2 = (h.x1 + (h.x2 - h.x1) * growth) * width;
            const y2 = (h.y1 + (h.y2 - h.y1) * growth) * height;

            const thickness = h.depth > 4 ? 2.1 : 1.05;
            const pulse = 0.8 + Math.sin(elapsed * 0.55 + h.delay) * 0.2;

            // Soft outer glow.
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.lineWidth = thickness * 4;
            ctx.strokeStyle = `rgba(49, 197, 145, ${0.12 * pulse})`;
            ctx.shadowBlur = 13;
            ctx.shadowColor = "#36D4A1";
            ctx.stroke();

            // Visible filament core.
            ctx.shadowBlur = 0;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.lineWidth = thickness;
            ctx.strokeStyle = `rgba(120, 230, 183, ${0.38 * pulse})`;
            ctx.stroke();

            // Tiny growth tip.
            if (growth < 1) {
                ctx.beginPath();
                ctx.arc(x2, y2, 2, 0, Math.PI * 2);
                ctx.fillStyle = "rgba(164, 244, 207, 0.8)";
                ctx.fill();
            }
        }
    }

    function drawAmoeba(cell, dt) {
        // Slow, irregular drifting.
        cell.phase += dt * 0.38;
        cell.rotation += cell.rotationSpeed * dt;

        cell.x += cell.vx * dt / width;
        cell.y += cell.vy * dt / height;

        // Gently change direction rather than bouncing sharply.
        if (cell.x < 0.04 || cell.x > 0.96) cell.vx *= -1;
        if (cell.y < 0.05 || cell.y > 0.95) cell.vy *= -1;

        cell.x = Math.max(0.04, Math.min(0.96, cell.x));
        cell.y = Math.max(0.05, Math.min(0.95, cell.y));

        const cx = cell.x * width;
        const cy = cell.y * height;
        const points = 24;

        const coords = [];

        for (let i = 0; i < points; i++) {
            const angle = (i / points) * Math.PI * 2;

            // Changing harmonics create pseudopod-like extensions.
            const wave =
                Math.sin(angle * 3 + cell.phase) * 0.15 +
                Math.sin(angle * 5 - cell.phase * 0.7) * 0.09 +
                Math.cos(angle * 2 + cell.phase * 0.5) * 0.07;

            const radius = cell.size * (1 + wave);

            coords.push({
                x: Math.cos(angle) * radius,
                y: Math.sin(angle) * radius * 0.82
            });
        }

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(cell.rotation);

        // Smooth closed organic silhouette.
        ctx.beginPath();

        for (let i = 0; i < points; i++) {
            const current = coords[i];
            const next = coords[(i + 1) % points];

            const mx = (current.x + next.x) / 2;
            const my = (current.y + next.y) / 2;

            if (i === 0) ctx.moveTo(mx, my);

            ctx.quadraticCurveTo(
                current.x, current.y, mx, my
            );
        }

        ctx.closePath();

        ctx.fillStyle = cell.color + "20";
        ctx.strokeStyle = cell.color;
        ctx.lineWidth = 1.15;

        ctx.shadowBlur = 12;
        ctx.shadowColor = cell.color;
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Internal nucleus.
        ctx.beginPath();
        ctx.arc(
            Math.sin(cell.phase * 0.5) * 3,
            Math.cos(cell.phase * 0.4) * 3,
            cell.size * 0.25,
            0, Math.PI * 2
        );

        ctx.fillStyle = cell.color + "55";
        ctx.fill();

        ctx.restore();
    }

    function drawSpores(dt) {
        for (const s of spores) {
            s.y -= s.speed * dt / height;
            s.x += Math.sin(elapsed * 0.3 + s.phase) * 0.000025;

            if (s.y < -0.02) {
                s.y = 1.02;
                s.x = Math.random();
            }

            ctx.beginPath();
            ctx.arc(
                s.x * width,
                s.y * height,
                s.radius,
                0, Math.PI * 2
            );

            ctx.fillStyle = "rgba(211, 179, 129, 0.48)";
            ctx.fill();
        }
    }

    function render(now) {
        const dt = previousTime
            ? Math.min((now - previousTime) / 1000, 0.05)
            : 0;

        previousTime = now;
        elapsed += dt;

        ctx.clearRect(0, 0, width, height);

        drawAtmosphere();
        drawMycelium();

        for (const cell of organisms) {
            drawAmoeba(cell, dt);
        }

        drawSpores(dt);

        if (!reducedMotion) {
            requestAnimationFrame(render);
        }
    }

    resize();
    window.addEventListener("resize", resize);

    if (reducedMotion) {
        elapsed = 30;
        render(performance.now());
    } else {
        requestAnimationFrame(render);
    }
})();
