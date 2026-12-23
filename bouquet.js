window.drawBouquetFallback = () => {
    const canvas = document.getElementById('roseBouquet');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const palettes = {
        blue: ['#477da8', '#83bee6', '#bde7ff', '#e5f7ff'],
        white: ['#a7bad1', '#d6e6ef', '#f6fbff', '#ffffff'],
        pink: ['#b76491', '#e89fc3', '#ffd0e4', '#fff0f7']
    };
    function shape(points, fill, stroke, width = 1) {
        ctx.beginPath();
        points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.stroke(); }
    }
    function gradient(x1, y1, x2, y2, stops) {
        const g = ctx.createLinearGradient(x1, y1, x2, y2);
        stops.forEach(([at, color]) => g.addColorStop(at, color));
        return g;
    }
    function leaf(x, y, angle, size) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(size * .25, -size * .34, size * .8, -size * .3, size, 0);
        ctx.bezierCurveTo(size * .7, size * .22, size * .25, size * .24, 0, 0);
        ctx.fillStyle = gradient(0, -size * .3, 0, size * .25,
            [[0, '#a8d7d1'], [.5, '#6eaaa4'], [1, '#497e82']]);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(size * .55, -size * .03, size * .92, 0);
        ctx.strokeStyle = 'rgba(224,246,236,.7)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
    }
    function rose(x, y, radius, palette, phase) {
        const [dark, mid, light, rim] = palettes[palette];
        ctx.save();
        ctx.translate(x, y);
        function project(rad, theta, height) {
            const xx = rad * Math.cos(theta);
            const zz = rad * Math.sin(theta);
            return [xx, -.82 * height + .58 * zz];
        }
        const rings = [
            [1, 7, -.34, .83], [.79, 6, -.23, .89],
            [.59, 5, -.10, .91], [.40, 4, .02, .84], [.23, 3, .13, .71]
        ];
        rings.forEach(([scale, count, base, height], ring) => {
            const rad = radius * scale;
            const petals = Array.from({ length: count }, (_, j) => {
                const angle = phase + j * Math.PI * 2 / count + ring * .58;
                return { angle, depth: Math.sin(angle) };
            }).sort((a, b) => a.depth - b.depth);
            petals.forEach(({ angle }) => {
                function point(u, t) {
                    const theta = angle + u * (Math.PI / count) * 1.37;
                    const edge = t * (.71 + .29 * Math.cos(u * Math.PI / 2));
                    const r = rad * (.25 + .75 * t) * (1 - .11 * u * u * t);
                    const h = radius * (base + height * edge - .24 * Math.pow(edge, 5));
                    return project(r, theta, h);
                }
                const outline = [];
                for (let k = 0; k <= 12; k++) outline.push(point(-1, k / 12));
                for (let k = 1; k <= 24; k++) outline.push(point(-1 + 2 * k / 24, 1));
                for (let k = 11; k >= 0; k--) outline.push(point(1, k / 12));
                const ys = outline.map(p => p[1]);
                const xs = outline.map(p => p[0]);
                const minY = Math.min(...ys), maxY = Math.max(...ys);
                const minX = Math.min(...xs), maxX = Math.max(...xs);
                shape(outline, gradient(minX, minY, maxX * .65, maxY,
                    [[0, rim], [.24, light], [.64, mid], [1, dark]]),
                    'rgba(255,255,255,.24)', .75);
                ctx.beginPath();
                for (let k = 0; k <= 24; k++) {
                    const [px, py] = point(-1 + 2 * k / 24, 1);
                    if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                }
                ctx.strokeStyle = rim;
                ctx.globalAlpha = .72;
                ctx.lineWidth = Math.max(.8, radius * .023);
                ctx.stroke();
                ctx.globalAlpha = 1;
            });
        });
        ctx.beginPath();
        for (let i = 0; i < 75; i++) {
            const t = i / 74;
            const [px, py] = project(radius * (.018 + .12 * t), phase + t * Math.PI * 4, radius * (.55 - .18 * t));
            if (!i) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = light;
        ctx.lineWidth = radius * .035;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
    }
    function draw() {
        const size = canvas.getBoundingClientRect().width;
        if (!size) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(size * dpr);
        canvas.height = Math.round(size * dpr);
        ctx.setTransform(canvas.width / 640, 0, 0, canvas.height / 640, 0, 0);
        const shadow = ctx.createRadialGradient(322, 568, 8, 322, 568, 160);
        shadow.addColorStop(0, 'rgba(58,104,151,.19)');
        shadow.addColorStop(1, 'rgba(58,104,151,0)');
        ctx.save();
        ctx.translate(0, 568);
        ctx.scale(1, .20);
        ctx.translate(0, -568);
        ctx.fillStyle = shadow;
        ctx.fillRect(150, 400, 340, 335);
        ctx.restore();

        shape([[105,253],[166,216],[255,244],[317,206],[389,242],[482,207],[535,260],[363,558],[284,557]],
            gradient(110, 240, 500, 480, [[0,'#f4fbff'],[.32,'#c3e3f7'],[.66,'#8bbddd'],[1,'#e4f4ff']]), '#a2cbe5', 1.4);
        shape([[105,253],[166,216],[206,366],[294,545]],
            gradient(110, 250, 280, 520, [[0,'#e8f7ff'],[.5,'#a8d4ed'],[1,'#74aaca']]));
        shape([[535,260],[482,207],[450,357],[357,545]],
            gradient(530, 250, 360, 540, [[0,'#edfaff'],[.5,'#a8d1eb'],[1,'#78accd']]));

        const flowers = [
            [230,166,49,'white',.4], [320,139,52,'blue',1.3], [408,169,49,'pink',.9],
            [167,225,48,'pink',2.2], [262,232,55,'blue',.6], [360,218,56,'white',1.9],
            [460,236,49,'blue',2.8], [217,298,53,'white',1.1], [316,295,60,'pink',2.4],
            [411,303,54,'blue',.2]
        ];
        flowers.forEach(([x,y,r], i) => {
            ctx.beginPath();
            ctx.moveTo(x, y + 14);
            ctx.quadraticCurveTo(x + (320-x)*.25, 385, 320 + (i-5)*3, 530);
            ctx.strokeStyle = '#518c86';
            ctx.lineWidth = 5;
            ctx.stroke();
            ctx.strokeStyle = '#a2c7ad';
            ctx.lineWidth = 1.4;
            ctx.stroke();
        });
        [[199,299,-2.55,65],[252,346,-2.75,65],[425,307,-.4,71],
         [388,360,-.45,65],[175,261,-2.8,54],[467,272,-.25,55],
         [301,368,-2.5,56],[354,373,-.65,55]].forEach(v => leaf(...v));
        flowers.forEach(([x,y,r,p,phase]) => rose(x,y,r,p,phase));

        ctx.beginPath();
        ctx.moveTo(120, 345);
        ctx.bezierCurveTo(178, 362, 238, 395, 321, 456);
        ctx.bezierCurveTo(358, 492, 350, 532, 340, 559);
        ctx.lineTo(286, 558);
        ctx.bezierCurveTo(233, 481, 179, 425, 120, 345);
        ctx.closePath();
        ctx.fillStyle = gradient(130, 350, 350, 555, [[0,'#e9f8ff'],[.35,'#b9def3'],[.75,'#91c2df'],[1,'#cdeafa']]);
        ctx.fill();
        ctx.strokeStyle = '#a6cce4'; ctx.lineWidth = 1.3; ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(520, 341);
        ctx.bezierCurveTo(468, 362, 399, 402, 315, 467);
        ctx.bezierCurveTo(298, 496, 299, 534, 302, 559);
        ctx.lineTo(354, 559);
        ctx.bezierCurveTo(401, 476, 469, 413, 520, 341);
        ctx.closePath();
        ctx.fillStyle = gradient(320, 440, 510, 380, [[0,'#85b8d8'],[.35,'#b8def4'],[.7,'#e9f8ff'],[1,'#c8e8fa']]);
        ctx.fill(); ctx.strokeStyle = '#a2c9e2'; ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(321, 465); ctx.quadraticCurveTo(357, 492, 352, 550);
        ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.stroke();
        shape([[279,505],[358,502],[357,520],[283,525]],
            gradient(280, 502, 280, 525, [[0,'#d986ac'],[.3,'#ffd5e6'],[.65,'#f4a7c7'],[1,'#bf719e']]));
        function bow(side) {
            ctx.save();
            ctx.translate(319, 510);
            ctx.scale(side, 1);
            ctx.beginPath();
            ctx.moveTo(0,0);
            ctx.bezierCurveTo(23,-40, 70,-41, 64,-14);
            ctx.bezierCurveTo(62,10, 27,13, 0,0);
            ctx.fillStyle = gradient(0,-35,30,12, [[0,'#ffe4ef'],[.35,'#f9b9d4'],[.7,'#db88b1'],[1,'#b96d9d']]);
            ctx.fill();
            ctx.strokeStyle = '#d48aac'; ctx.lineWidth = 1.2; ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(3,2); ctx.bezierCurveTo(27,10,28,39,46,59);
            ctx.lineTo(28,54); ctx.lineTo(23,68);
            ctx.bezierCurveTo(10,47,11,23,0,6); ctx.closePath();
            ctx.fillStyle = gradient(4,0,39,60, [[0,'#d783aa'],[.4,'#ffd3e5'],[1,'#e798bd']]);
            ctx.fill();
            ctx.restore();
        }
        bow(-1); bow(1);
        ctx.beginPath(); ctx.ellipse(319,510,9,8,0,0,Math.PI*2);
        ctx.fillStyle = gradient(311,502,326,518, [[0,'#ffe1ee'],[.5,'#ed9dc0'],[1,'#bb719b']]);
        ctx.fill();
    }
    draw();
    if ('ResizeObserver' in window) new ResizeObserver(draw).observe(canvas);
    else window.addEventListener('resize', draw);
};
