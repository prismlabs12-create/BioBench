
(() => {
    const canvas = document.getElementById("bio-canvas");
    const tool = window.BIOBENCH_TOOL;

    if (!canvas || !tool) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const operation = tool.operation;
    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const TAU = Math.PI * 2;
    const FPS = window.innerWidth < 900 ? 12 : 24;
    const FRAME_TIME = 1000 / FPS;


    const C = {
        violet: "#9875FF",
        cyan: "#48D9D9",
        coral: "#E98B98",
        amber: "#D9B77D",
        pale: "#DCE6EF"
    };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let time = 0;
    let lastFrame = 0;
    let accumulator = 0;

    canvas.style.opacity = "0.82";
    canvas.style.mixBlendMode = "normal";

    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 900 ? 1 : 1.25);
        width = window.innerWidth;
        height = window.innerHeight;

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = width + "px";
        canvas.style.height = height + "px";

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawFrame(0);
    }

    function glow(x, y, radius, color) {
        const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
        g.addColorStop(0, color + "19");
        g.addColorStop(1, color + "00");
        ctx.fillStyle = g;
        ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    function line(x1, y1, x2, y2, color, thickness = 1) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = color;
        ctx.lineWidth = thickness;
        ctx.stroke();
    }

    function helix(x, y, length, radius, paired = false) {
        const steps = 100;
        const top = y - length / 2;

        glow(x, y, radius * 3.5, C.violet);

        for (let i = 0; i <= steps; i++) {
            const p = i / steps;
            const yy = top + p * length;
            const angle = p * Math.PI * 8 + time * 0.12;

            const ax = x + Math.sin(angle) * radius;
            const bx = x - Math.sin(angle) * radius;

            if (i % 3 === 0) {
                line(ax, yy, bx, yy, "rgba(190,190,225,0.20)", 0.8);
            }

            ctx.beginPath();
            ctx.arc(ax, yy, 1.8, 0, TAU);
            ctx.fillStyle = "rgba(72,217,217,0.60)";
            ctx.fill();

            ctx.beginPath();
            ctx.arc(bx, yy, 1.8, 0, TAU);
            ctx.fillStyle = "rgba(233,139,152,0.60)";
            ctx.fill();
        }

        for (const side of [1, -1]) {
            ctx.beginPath();

            for (let i = 0; i <= steps; i++) {
                const p = i / steps;
                const yy = top + p * length;
                const angle = p * Math.PI * 8 + time * 0.12;
                const xx = x + side * Math.sin(angle) * radius;

                if (i === 0) ctx.moveTo(xx, yy);
                else ctx.lineTo(xx, yy);
            }

            ctx.strokeStyle = side === 1
                ? "rgba(72,217,217,0.40)"
                : "rgba(152,117,255,0.42)";
            ctx.lineWidth = 1.6;
            ctx.stroke();
        }

        if (paired) {
            ctx.font = "11px monospace";
            ctx.fillStyle = C.pale;
            ctx.fillText("5′", x + radius + 12, top + 8);
            ctx.fillText("3′", x + radius + 12, top + length);
            ctx.fillText("3′", x - radius - 29, top + 8);
            ctx.fillText("5′", x - radius - 29, top + length);
        }
    }

    function drawDNA() {
        const x = width * 0.79;
        const y = height * 0.51;
        const length = Math.min(height * 0.68, 570);
        helix(x, y, length, Math.min(width * 0.035, 31), true);
    }

    function drawTranscription() {
        const x = width * 0.76;
        const y = height * 0.48;
        const length = Math.min(height * 0.48, 390);

        helix(x - 35, y, length, 20);

        // Polymerase complex.
        const px = x + 5 + Math.sin(time * 0.18) * 8;
        const py = y + Math.sin(time * 0.13) * 5;

        glow(px, py, 66, C.coral);

        ctx.beginPath();
        ctx.ellipse(px, py, 30, 23, -0.2, 0, TAU);
        ctx.fillStyle = "rgba(233,139,152,0.10)";
        ctx.fill();
        ctx.strokeStyle = "rgba(233,139,152,0.58)";
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.font = "10px monospace";
        ctx.fillStyle = "rgba(220,230,239,0.70)";
        ctx.fillText("RNA POL", px - 22, py + 4);

        // Emerging RNA strand.
        ctx.beginPath();

        for (let i = 0; i <= 65; i++) {
            const p = i / 65;
            const xx = x + 35 + p * Math.min(width * 0.16, 135);
            const yy = y + 25 + Math.sin(p * 12 + time * 0.25) * 11;

            if (i === 0) ctx.moveTo(xx, yy);
            else ctx.lineTo(xx, yy);
        }

        ctx.strokeStyle = "rgba(233,139,152,0.58)";
        ctx.lineWidth = 2;
        ctx.stroke();
    }

    function drawTranslation() {
        const x = width * 0.77;
        const y = height * 0.52;
        const radius = Math.min(width * 0.055, 52);

        glow(x, y, 125, C.violet);

        // mRNA strand.
        line(
            x - radius * 2.5, y + 34,
            x + radius * 2.5, y + 34,
            "rgba(72,217,217,0.52)", 2
        );

        // Ribosomal subunits.
        ctx.beginPath();
        ctx.ellipse(x, y - 13, radius, 29, 0, Math.PI, TAU);
        ctx.strokeStyle = "rgba(152,117,255,0.65)";
        ctx.lineWidth = 1.7;
        ctx.stroke();
        ctx.fillStyle = "rgba(152,117,255,0.07)";
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(x, y + 10, radius * 0.83, 20, 0, 0, Math.PI);
        ctx.strokeStyle = "rgba(233,139,152,0.58)";
        ctx.lineWidth = 1.7;
        ctx.stroke();

        // Codon markers.
        const labels = ["AUG", "GCU", "UAC", "GGA"];
        ctx.font = "10px monospace";
        labels.forEach((label, i) => {
            const xx = x - radius * 2.2 + i * radius * 1.1;
            ctx.fillStyle = "rgba(220,230,239,0.52)";
            ctx.fillText(label, xx, y + 59);
        });

        // Growing polypeptide chain.
        ctx.beginPath();

        for (let i = 0; i < 7; i++) {
            const px = x + Math.sin(i * 0.8 + time * 0.15) * 9;
            const py = y - 40 - i * 12;

            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }

        ctx.strokeStyle = "rgba(217,183,125,0.65)";
        ctx.lineWidth = 1.7;
        ctx.stroke();

        for (let i = 0; i < 7; i++) {
            const px = x + Math.sin(i * 0.8 + time * 0.15) * 9;
            const py = y - 40 - i * 12;

            ctx.beginPath();
            ctx.arc(px, py, 3, 0, TAU);
            ctx.fillStyle = "rgba(217,183,125,0.75)";
            ctx.fill();
        }
    }

    function drawFlask(x, y, w, h, fill, color) {
        const top = y - h / 2;
        const bottom = y + h / 2;
        const neck = w * 0.25;

        ctx.beginPath();
        ctx.moveTo(x - neck / 2, top);
        ctx.lineTo(x - neck / 2, y - h * 0.05);
        ctx.lineTo(x - w / 2, bottom - 12);
        ctx.quadraticCurveTo(x - w / 2, bottom, x, bottom);
        ctx.quadraticCurveTo(x + w / 2, bottom, x + w / 2, bottom - 12);
        ctx.lineTo(x + neck / 2, y - h * 0.05);
        ctx.lineTo(x + neck / 2, top);

        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        const liquidY = bottom - h * fill;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x - w / 2 + 3, bottom - 4);
        ctx.lineTo(x + w / 2 - 3, bottom - 4);
        ctx.lineTo(x + w / 2 - 3, liquidY);
        ctx.lineTo(x - w / 2 + 3, liquidY);
        ctx.closePath();
        ctx.fillStyle = color.replace("0.55", "0.07");
        ctx.fill();
        ctx.restore();

        line(
            x - w * 0.27, liquidY,
            x + w * 0.27, liquidY,
            color, 1
        );
    }

    function drawMolecules() {
        const x = width * 0.78;
        const y = height * 0.53;
        const w = Math.min(width * 0.16, 145);
        const h = Math.min(height * 0.36, 270);

        glow(x, y, 145, C.cyan);
        drawFlask(x, y, w, h, 0.52, "rgba(72,217,217,0.55)");

        for (let i = 0; i < 25; i++) {
            const angle = i * 2.399;
            const r = Math.sqrt((i + 1) / 25);
            const px = x + Math.cos(angle + time * 0.035) * r * w * 0.30;
            const py = y + h * 0.17 + Math.sin(angle + time * 0.035) * r * h * 0.13;

            ctx.beginPath();
            ctx.arc(px, py, 1.7, 0, TAU);
            ctx.fillStyle = i % 3 === 0
                ? "rgba(233,139,152,0.58)"
                : "rgba(72,217,217,0.60)";
            ctx.fill();
        }
    }

    function drawDilution() {
        const y = height * 0.52;
        const w = Math.min(width * 0.12, 105);
        const h = Math.min(height * 0.29, 215);
        const gap = Math.min(width * 0.13, 135);
        const left = width * 0.78 - gap / 2;
        const right = width * 0.78 + gap / 2;

        glow(width * 0.78, y, 170, C.violet);

        drawFlask(left, y, w, h, 0.35, "rgba(233,139,152,0.55)");
        drawFlask(right, y, w, h, 0.65, "rgba(72,217,217,0.55)");

        line(left + w * 0.65, y, right - w * 0.65, y,
            "rgba(220,230,239,0.45)", 1.4);

        ctx.beginPath();
        ctx.moveTo(right - w * 0.75, y - 5);
        ctx.lineTo(right - w * 0.65, y);
        ctx.lineTo(right - w * 0.75, y + 5);
        ctx.strokeStyle = "rgba(220,230,239,0.45)";
        ctx.stroke();

        ctx.font = "10px monospace";
        ctx.fillStyle = "rgba(220,230,239,0.55)";
        ctx.fillText("STOCK", left - 20, y + h * 0.68);
        ctx.fillText("DILUTED", right - 25, y + h * 0.68);
    }

    function drawMass() {
        const x = width * 0.78;
        const y = height * 0.53;
        const w = Math.min(width * 0.23, 230);

        glow(x, y, 145, C.amber);

        // Analytical balance platform.
        line(x - w / 2, y + 65, x + w / 2, y + 65,
            "rgba(217,183,125,0.58)", 1.6);
        line(x, y + 5, x, y + 65,
            "rgba(217,183,125,0.48)", 1.4);

        ctx.beginPath();
        ctx.arc(x, y + 2, 5, 0, TAU);
        ctx.strokeStyle = "rgba(217,183,125,0.65)";
        ctx.stroke();

        // Weighing pan.
        ctx.beginPath();
        ctx.moveTo(x - 37, y + 30);
        ctx.quadraticCurveTo(x, y + 45, x + 37, y + 30);
        ctx.strokeStyle = "rgba(217,183,125,0.62)";
        ctx.stroke();

        // Powder particles.
        for (let i = 0; i < 13; i++) {
            const px = x + Math.sin(i * 2.1) * 18;
            const py = y + 20 + (i % 4) * 3;

            ctx.beginPath();
            ctx.arc(px, py, 1.8, 0, TAU);
            ctx.fillStyle = "rgba(217,183,125,0.68)";
            ctx.fill();
        }

        // Subtle mass indicator.
        ctx.font = "11px monospace";
        ctx.fillStyle = "rgba(220,230,239,0.52)";
        ctx.fillText("MASS", x - 16, y + 91);
    }

    function drawToolScene() {
        const x = width * 0.78;
        const y = height * 0.5;

        switch (operation) {
            case "dna_analysis":
                drawDNA();
                break;

            case "reverse_complement":
                helix(
                    x, y,
                    Math.min(height * 0.68, 570),
                    Math.min(width * 0.035, 31),
                    true
                );
                break;

            case "transcription":
                drawTranscription();
                break;

            case "protein_translation":
                drawTranslation();
                break;

            case "molarity":
                drawMolecules();
                break;

            case "dilution":
                drawDilution();
                break;

            case "required_mass":
                drawMass();
                break;

            default:
                drawDNA();
        }
    }

    function drawFrame(dt) {
        if (dt) time += dt;

        ctx.clearRect(0, 0, width, height);

        // A quiet atmospheric glow behind the scientific illustration.
        const x = width * 0.78;
        const y = height * 0.5;
        const radius = Math.max(width, height) * 0.40;

        const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
        g.addColorStop(0, "rgba(91,76,145,0.12)");
        g.addColorStop(1, "rgba(91,76,145,0)");

        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);

        drawToolScene();
    }

    let animationId = null;

    function render(now) {
        animationId = null;

        if (document.hidden || reducedMotion) return;

        const delta = lastFrame
            ? Math.min(now - lastFrame, 50)
            : FRAME_TIME;

        lastFrame = now;
        accumulator += delta;

        if (accumulator >= FRAME_TIME) {
            const dt = Math.min(accumulator / 1000, 0.05);
            accumulator = 0;
            drawFrame(dt);
        }

        animationId = requestAnimationFrame(render);
    }

    function startRender() {
        if (reducedMotion || document.hidden || animationId !== null) return;
        lastFrame = 0;
        animationId = requestAnimationFrame(render);
    }

    function stopRender() {
        if (animationId !== null) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
        lastFrame = 0;
        accumulator = 0;
    }

    document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
            stopRender();
        } else {
            startRender();
        }
    });

    window.addEventListener("resize", resize, { passive: true });

    resize();
    startRender();

})();
