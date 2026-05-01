const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

/* ================= PAUSE ================= */
const pauseBtn = document.getElementById("pauseBtn");
const pauseMobileBtn = document.getElementById("pauseMobileBtn");

function togglePause() {
    paused = !paused;
    const label = paused ? "▶" : "⏸";
    pauseBtn.innerText = paused ? "▶ Resume" : "⏸ Pause";
    pauseMobileBtn.innerText = label;
    if (!paused) startTimer();
}

pauseBtn.onclick = togglePause;
pauseMobileBtn.onclick = togglePause;

/* ================= CANVAS ================= */
function resizeCanvas() {
    canvas.width  = canvas.clientWidth;
    canvas.height = canvas.clientHeight;

    // Keep paddle anchored near the bottom of the canvas after resize
    paddle.y = canvas.height - PADDLE_BOTTOM_MARGIN;
    if (paddle.x + paddle.w > canvas.width) {
        paddle.x = canvas.width - paddle.w;
    }

    // Re-scatter stars across new size
    stars.forEach(star => {
        star.x = Math.random() * canvas.width;
        star.y = Math.random() * canvas.height;
    });
}

window.addEventListener("resize", () => {
    resizeCanvas();
    brickW = canvas.width / cols;
});

/* ================= GAME VARIABLES ================= */
let level = 1;
let score = 0;
let lives = 3;
let paused = true;

// How far from the canvas bottom the paddle sits
// This keeps the paddle well ABOVE the mobile control strip
const PADDLE_BOTTOM_MARGIN = 30;

const scoreEl = document.getElementById("score");
const livesEl = document.getElementById("lives");
const timeEl  = document.getElementById("time");

/* ================= STAR BACKGROUND ================= */
const stars = [];
for (let i = 0; i < 120; i++) {
    stars.push({
        x: Math.random() * (canvas.clientWidth  || 300),
        y: Math.random() * (canvas.clientHeight || 500),
        r: Math.random() * 2 + 0.5,
        s: Math.random() * 0.4 + 0.1
    });
}

function drawStars() {
    ctx.fillStyle = "#0b132b";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "white";
    stars.forEach(star => {
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
        star.y += star.s;
        if (star.y > canvas.height) {
            star.y = 0;
            star.x = Math.random() * canvas.width;
        }
    });
}

/* ================= TIMER ================= */
let levelStartTime = 0;

function startTimer() {
    levelStartTime = performance.now();
}

function updateTimer() {
    const t = ((performance.now() - levelStartTime) / 1000).toFixed(1);
    timeEl.innerText = t + " s";
}

/* ================= PADDLE ================= */
const paddle = {
    w: 120,
    h: 14,
    x: 0,
    y: 0,
    speed: 9
};

/* ================= BALL ================= */
const ball = {
    r: 8,
    x: 0,
    y: 0,
    dx: 4,
    dy: -4
};

/* ================= BRICKS ================= */
const rows = 7;
const cols = 14;
const brickH = 22;
let brickW;
let bricks = [];

const brickColors = [
    "#BB9351","#EDCDAF","#C19A6B",
    "#CFB595","#A9846A","#B98663","#A6674C"
];

const patterns = [
    (r,c)=>true,
    (r,c)=>(r+c)%2===0,
    (r,c)=>c%2===0,
    (r,c)=>r%2===0,
    (r,c)=>Math.abs(c-cols/2)>r/2
];

function createBricks() {
    brickW = canvas.width / cols;
    bricks = [];
    const p = patterns[Math.min(level-1, patterns.length-1)];

    for (let r = 0; r < rows; r++) {
        bricks[r] = [];
        for (let c = 0; c < cols; c++) {
            bricks[r][c] = {
                hit: !p(r,c),
                color: brickColors[r % brickColors.length]
            };
        }
    }
    startTimer();
}

/* ================= KEYBOARD CONTROLS ================= */
let left = false, right = false;

document.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft")  left  = true;
    if (e.key === "ArrowRight") right = true;
    if (e.key === " " || e.key === "Escape") togglePause();
});
document.addEventListener("keyup", e => {
    if (e.key === "ArrowLeft")  left  = false;
    if (e.key === "ArrowRight") right = false;
});

/* ================= TOUCH / BUTTON CONTROLS ================= */
const leftBtn  = document.getElementById("leftBtn");
const rightBtn = document.getElementById("rightBtn");

// Use both touch and mouse events for widest compatibility
function setLeft(state)  { left  = state; }
function setRight(state) { right = state; }

leftBtn.addEventListener("touchstart",  e => { e.preventDefault(); setLeft(true);  }, { passive: false });
leftBtn.addEventListener("touchend",    e => { e.preventDefault(); setLeft(false); }, { passive: false });
leftBtn.addEventListener("touchcancel", e => { e.preventDefault(); setLeft(false); }, { passive: false });
leftBtn.addEventListener("mousedown",   () => setLeft(true));
leftBtn.addEventListener("mouseup",     () => setLeft(false));
leftBtn.addEventListener("mouseleave",  () => setLeft(false));

rightBtn.addEventListener("touchstart",  e => { e.preventDefault(); setRight(true);  }, { passive: false });
rightBtn.addEventListener("touchend",    e => { e.preventDefault(); setRight(false); }, { passive: false });
rightBtn.addEventListener("touchcancel", e => { e.preventDefault(); setRight(false); }, { passive: false });
rightBtn.addEventListener("mousedown",   () => setRight(true));
rightBtn.addEventListener("mouseup",     () => setRight(false));
rightBtn.addEventListener("mouseleave",  () => setRight(false));

/* ================= CANVAS SWIPE / DRAG (alternative touch on canvas) ================= */
let lastTouchX = null;

canvas.addEventListener("touchstart", e => {
    lastTouchX = e.touches[0].clientX;
}, { passive: true });

canvas.addEventListener("touchmove", e => {
    if (lastTouchX === null || paused) return;
    const dx = e.touches[0].clientX - lastTouchX;
    lastTouchX = e.touches[0].clientX;
    paddle.x = Math.max(0, Math.min(canvas.width - paddle.w, paddle.x + dx * 1.4));
}, { passive: true });

canvas.addEventListener("touchend", () => {
    lastTouchX = null;
}, { passive: true });

/* ================= DRAW ================= */
function drawBricks() {
    bricks.forEach((row, r) => {
        row.forEach((b, c) => {
            if (!b.hit) {
                ctx.fillStyle = b.color;
                ctx.fillRect(
                    c * brickW + 2,
                    r * brickH + 40,
                    brickW - 4,
                    brickH - 4
                );
            }
        });
    });
}

function drawPaddle() {
    ctx.fillStyle = "#f1f1f1";
    ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
}

function drawBall() {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fillStyle = "gold";
    ctx.fill();
}

/* ================= COLLISION ================= */
function collision() {
    bricks.forEach((row, r) => {
        row.forEach((b, c) => {
            if (!b.hit) {
                let bx = c * brickW;
                let by = r * brickH + 40;
                if (
                    ball.x > bx &&
                    ball.x < bx + brickW &&
                    ball.y > by &&
                    ball.y < by + brickH
                ) {
                    b.hit = true;
                    ball.dy *= -1;
                    score += 10;
                    scoreEl.innerText = score;
                }
            }
        });
    });
}

/* ================= GAME LOOP ================= */
function gameLoop() {
    if (!paused) {
        drawStars();
        updateTimer();

        if (left  && paddle.x > 0)                         paddle.x -= paddle.speed;
        if (right && paddle.x < canvas.width - paddle.w)   paddle.x += paddle.speed;

        ball.x += ball.dx;
        ball.y += ball.dy;

        if (ball.x < ball.r || ball.x > canvas.width - ball.r) ball.dx *= -1;
        if (ball.y < ball.r) ball.dy *= -1;

        // Paddle bounce
        if (
            ball.y + ball.r > paddle.y &&
            ball.y + ball.r < paddle.y + paddle.h + Math.abs(ball.dy) &&
            ball.x > paddle.x &&
            ball.x < paddle.x + paddle.w
        ) {
            ball.dy = -Math.abs(ball.dy); // always bounce upward
            // Angle based on hit position
            const hitPos = (ball.x - paddle.x) / paddle.w - 0.5;
            ball.dx = hitPos * 8;
        }

        // Ball lost
        if (ball.y > canvas.height + ball.r) {
            lives--;
            livesEl.innerText = "❤️ ".repeat(lives);
            resetBall();
            if (lives <= 0) {
                document.getElementById("gameOver").style.display = "flex";
                paused = true;
                requestAnimationFrame(gameLoop);
                return;
            }
        }

        collision();

        if (bricks.flat().every(b => b.hit)) {
            level++;
            document.getElementById("stars").innerText =
                "★".repeat(Math.min(level, 3)) + "☆".repeat(Math.max(0, 3 - level));
            createBricks();
        }

        drawBricks();
        drawPaddle();
        drawBall();
    } else {
        // Still render background when paused so it doesn't freeze
        drawStars();
        drawBricks();
        drawPaddle();
        drawBall();
    }
    requestAnimationFrame(gameLoop);
}

/* ================= RESET ================= */
function resetBall() {
    ball.x  = canvas.width / 2;
    ball.y  = paddle.y - ball.r - 2;
    ball.dy = -4;
    ball.dx = 4;
}

/* ================= START ================= */
document.getElementById("startBtn").onclick = () => {
    document.getElementById("startScreen").style.display = "none";
    document.getElementById("gameUI").classList.remove("hidden");

    // Canvas dimensions are now known — initialise properly
    resizeCanvas();
    init();

    paused = false;
    startTimer();
};

function init() {
    paddle.x = canvas.width  / 2 - paddle.w / 2;
    paddle.y = canvas.height - PADDLE_BOTTOM_MARGIN;
    score = 0;
    lives = 3;
    level = 1;
    scoreEl.innerText = score;
    livesEl.innerText = "❤️ ".repeat(lives);
    document.getElementById("stars").innerText = "★ ☆ ☆";
    document.getElementById("gameOver").style.display = "none";
    createBricks();
    resetBall();
}

gameLoop();
