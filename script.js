(() => {
    'use strict';

    const CONFIG = {
        GRADUATION_ISO: '2025-09-18T15:30:00',
        UPDATE_INTERVAL_MS: 1000,
        ANIMATION: {
            MAX_CONFETTI: 200,
            MAX_BALLOONS: 25,
            MAX_FIREWORK_ROCKETS: 5,
        },
        COLORS: {
            CONFETTI: ['#FFD700', '#FF69B4', '#00CED1', '#32CD32', '#FF4500', '#FFFFFF', '#BA55D3', '#FFA500'],
            FIREWORK: ['#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF', '#FFFFFF'],
            BALLOON: ['#FF6347', '#4682B4', '#3CB371', '#FFD700', '#DB7093', '#87CEEB', '#90EE90']
        }
    };

    const TARGET_TIME = new Date(CONFIG.GRADUATION_ISO).getTime();

    const DOM = {
        header: null,
        countdownSection: null,
        graduationMessageSection: null,
        graduationMessageHeading: null,
        day: null,
        hour: null,
        minute: null,
        second: null,
        canvas: null,
        body: null
    };

    let canvasContext = null;

    const state = {
        confettiParticles: [],
        fireworkRockets: [],
        fireworkSparks: [],
        balloons: [],
        countdownTimerId: null,
        rafId: null,
        isCelebrationStarted: false
    };

    const utils = {
        /**
         * Returns a random item from the given array.
         * @param {Array} arr
         * @returns {*}
         */
        randItem: arr => arr[Math.floor(Math.random() * arr.length)],
        /**
         * Clamps a value between a minimum and maximum.
         * @param {number} val
         * @param {number} min
         * @param {number} max
         * @returns {number}
         */
        clamp: (val, min, max) => Math.min(Math.max(val, min), max),
        /**
         * Pads a number with leading zeros to ensure two digits.
         * @param {number} num
         * @returns {string}
         */
        padTime: num => String(num).padStart(2, '0')
    };

    function initializeDOM() {
        const ids = {
            header: 'countdown-header',
            countdownSection: 'countdown',
            graduationMessageSection: 'graduation-message',
            graduationMessageHeading: 'graduation-message-title',
            day: 'countdown-days',
            hour: 'countdown-hours',
            minute: 'countdown-minutes',
            second: 'countdown-seconds',
            canvas: 'confetti-canvas'
        };

        for (const [key, id] of Object.entries(ids)) {
            DOM[key] = document.getElementById(id);
            if (!DOM[key]) {
                console.warn(`Element not found: ${id}`);
            }
        }

        DOM.body = document.body;

        canvasContext = DOM.canvas.getContext('2d');
        initializeCanvas();
    }

    function initializeCanvas() {
        const resizeCanvas = () => {
            DOM.canvas.width = window.innerWidth;
            DOM.canvas.height = window.innerHeight;
        };
        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();
    }

    function startCountdown() {
        tickCountdown();
        state.countdownTimerId = setInterval(tickCountdown, CONFIG.UPDATE_INTERVAL_MS);
    }

    function tickCountdown() {
        const remaining = computeRemaining();

        if (remaining) {
            const { days, hours, minutes, seconds } = remaining;
            updateTimeDisplay(days, hours, minutes, seconds);
            return;
        }

        stopCountdown();
        startCelebration();
    }

    function computeRemaining() {
        const now = Date.now();
        const diff = TARGET_TIME - now;

        if (diff <= 0) {
            return null;
        }

        const days = Math.floor(diff / 86400000);
        const hours = Math.floor((diff % 86400000) / 3600000);
        const minutes = Math.floor((diff % 3600000) / 60000);
        const seconds = Math.floor((diff % 60000) / 1000);

        return { days, hours, minutes, seconds, diff };
    }

    function updateTimeDisplay(days, hours, minutes, seconds) {
        DOM.day.textContent = utils.padTime(days);
        DOM.hour.textContent = utils.padTime(hours);
        DOM.minute.textContent = utils.padTime(minutes);
        DOM.second.textContent = utils.padTime(seconds);
    }


    function stopCountdown() {
        clearInterval(state.countdownTimerId);
        state.countdownTimerId = null;
    }

    class ConfettiParticle {
        constructor() {
            this.reset(true);
        }

        reset(initial = false) {
            this.size = Math.random() * 10 + 5;
            this.heightScale = Math.random() * 0.5 + 0.5; // Store a random height scale
            this.x = Math.random() * DOM.canvas.width;
            this.y = initial
                ? Math.random() * DOM.canvas.height
                : -this.size - Math.random() * 40;
            this.color = utils.randItem(CONFIG.COLORS.CONFETTI);
            this.weight = Math.random() * 0.5 + 0.2;
            this.angle = Math.random() * Math.PI * 2;
            this.rotationSpeed = Math.random() * 0.02 - 0.01;
            this.opacity = 1;
            this.drift = Math.random() * 2 - 1;
        }

        update() {
            this.y += this.weight * 3;
            this.x += Math.sin(this.angle + this.y * 0.05) + this.drift;
            this.angle += this.rotationSpeed;
            this.weight += 0.004;
            this.opacity -= 0.003;

            if (this.y > DOM.canvas.height + this.size || this.opacity <= 0) {
                this.reset();
            }
        }

        draw() {
            canvasContext.save();
            canvasContext.translate(this.x + this.size / 2, this.y + this.size / 2);
            canvasContext.rotate(this.angle);
            canvasContext.globalAlpha = this.opacity;
            canvasContext.fillStyle = this.color;
            canvasContext.fillRect(-this.size / 2, -this.size / 2, this.size, this.size * this.heightScale);
            canvasContext.restore();
        }
    }

    class FireworkRocket {
        constructor() {
            this.reset();
        }

        reset() {
            this.x = Math.random() * DOM.canvas.width * 0.8 + DOM.canvas.width * 0.1;
            this.y = DOM.canvas.height;
            this.targetY = Math.random() * (DOM.canvas.height / 2) + (DOM.canvas.height / 10);
            this.speed = Math.random() * 3 + 4;
            this.color = utils.randItem(CONFIG.COLORS.FIREWORK);
            this.size = 3;
            this.trail = [];
        }

        update() {
            this.y -= this.speed;
            this.trail.push({ x: this.x, y: this.y, opacity: 1 });

            if (this.trail.length > 10) this.trail.shift();

            this.trail.forEach(t => (t.opacity -= 0.1));
            this.trail = this.trail.filter(t => t.opacity > 0);

            if (this.y <= this.targetY) this.explode();
        }

        explode() {
            const count = Math.floor(Math.random() * 100) + 100;
            for (let i = 0; i < count; i++) {
                state.fireworkSparks.push(new FireworkSpark(this.x, this.y, this.color));
            }
            this.reset();
        }

        draw() {
            this.trail.forEach(p => {
                canvasContext.globalAlpha = p.opacity;
                canvasContext.fillStyle = this.color;
                canvasContext.fillRect(p.x - this.size / 2, p.y - this.size / 2, this.size, this.size);
            });

            canvasContext.globalAlpha = 1;
            canvasContext.fillStyle = this.color;
            canvasContext.fillRect(this.x - this.size, this.y - this.size, this.size * 2, this.size * 2);
        }
    }

    class FireworkSpark {
        constructor(x, y, baseColor) {
            this.x = x;
            this.y = y;
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 5 + 2;
            this.vx = Math.cos(angle) * speed;
            this.vy = Math.sin(angle) * speed;
            this.gravity = 0.1;
            this.lifespan = Math.random() * 60 + 60;
            this.size = Math.random() * 2 + 1;
            this.color = baseColor;
            this.opacity = 1;
        }

        update() {
            this.x += this.vx;
            this.y += this.vy;
            this.vy += this.gravity;
            this.lifespan--;
            this.opacity = utils.clamp(this.lifespan / 100, 0, 1);
        }

        draw() {
            if (this.lifespan <= 0) return;

            canvasContext.globalAlpha = this.opacity;
            canvasContext.fillStyle = this.color;
            canvasContext.beginPath();
            canvasContext.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            canvasContext.fill();
        }
    }

    class Balloon {
        constructor() {
            this.reset(true);
        }

        reset(initial = false) {
            this.x = Math.random() * DOM.canvas.width;
            this.y = initial
                ? Math.random() * DOM.canvas.height
                : DOM.canvas.height + Math.random() * 120 + 50;
            this.radiusX = Math.random() * 20 + 25;
            this.radiusY = this.radiusX * (Math.random() * 0.2 + 1.1);
            this.speedY = Math.random() * 1 + 1;
            this.swayFactor = Math.random() * 0.02 + 0.01;
            this.swayOffset = Math.random() * Math.PI * 2;
            this.color = utils.randItem(CONFIG.COLORS.BALLOON);
            this.stringLength = Math.random() * 50 + 50;
            this.opacity = 0.85;
            this.lifespan = Math.random() * 300 + 300;
        }

        update() {
            this.y -= this.speedY;
            this.x += Math.sin(this.swayOffset + this.y * this.swayFactor) * 1.5;
            this.lifespan--;

            if (this.y < -this.radiusY * 2 || this.lifespan <= 0) {
                this.reset();
            }
        }

        draw() {
            if (this.lifespan <= 0) return;

            canvasContext.save();
            canvasContext.globalAlpha = this.opacity;

            // Balloon body
            canvasContext.beginPath();
            canvasContext.ellipse(this.x, this.y, this.radiusX, this.radiusY, 0, 0, Math.PI * 2);
            canvasContext.fillStyle = this.color;
            canvasContext.fill();

            // Highlight
            canvasContext.beginPath();
            canvasContext.ellipse(this.x - this.radiusX * 0.3, this.y - this.radiusY * 0.4, this.radiusX * 0.3, this.radiusY * 0.2, 0, 0, Math.PI * 2);
            canvasContext.fillStyle = 'rgba(255,255,255,0.5)';
            canvasContext.fill();

            // String
            canvasContext.beginPath();
            canvasContext.moveTo(this.x, this.y + this.radiusY * 0.9);
            const endX = this.x + Math.sin(this.swayOffset + this.y * this.swayFactor * 2) * 10;
            canvasContext.lineTo(endX, this.y + this.radiusY + this.stringLength);
            canvasContext.strokeStyle = '#555';
            canvasContext.lineWidth = 1.5;
            canvasContext.stroke();

            canvasContext.restore();
        }
    }

    function startCelebration() {
        if (state.isCelebrationStarted) {
            return;
        }
        state.isCelebrationStarted = true;

        revealGraduationMessage();
        applyGraduationBackgroundAnimation();
        burstConfetti();
        releaseBalloons();
        launchFireworks();
        animate();
    }

    function revealGraduationMessage() {
        DOM.header.classList.add('is-hidden');
        DOM.countdownSection.classList.add('is-hidden');
        DOM.graduationMessageSection.classList.remove('is-hidden');
    }

    function applyGraduationBackgroundAnimation() {
        DOM.body.style.background = 'linear-gradient(135deg, var(--gradient-end), var(--gradient-mid), #FFD700)';
        DOM.body.style.backgroundSize = '400% 400%';
        DOM.body.style.animation = 'gradientAnimation 10s ease infinite alternate';
    }

    function burstConfetti() {
        for (let i = 0; i < CONFIG.ANIMATION.MAX_CONFETTI; i++) {
            state.confettiParticles.push(new ConfettiParticle());
        }
    }

    function launchFireworks() {
        for (let i = 0; i < CONFIG.ANIMATION.MAX_FIREWORK_ROCKETS; i++) {
            state.fireworkRockets.push(new FireworkRocket());
        }
    }

    function releaseBalloons() {
        for (let i = 0; i < CONFIG.ANIMATION.MAX_BALLOONS; i++) {
            state.balloons.push(new Balloon());
        }
    }

    function animate() {
        canvasContext.clearRect(0, 0, DOM.canvas.width, DOM.canvas.height);

        canvasContext.globalCompositeOperation = 'lighter';
        state.fireworkSparks.forEach(spark => {
            spark.update();
            spark.draw();
        });

        canvasContext.globalCompositeOperation = 'source-over';

        state.fireworkRockets.forEach(rocket => {
            rocket.update();
            rocket.draw();
        });

        state.confettiParticles.forEach(particle => {
            particle.update();
            particle.draw();
        });

        state.balloons.forEach(balloon => {
            balloon.update();
            balloon.draw();
        });

        state.fireworkSparks = state.fireworkSparks.filter(s => s.lifespan > 0);

        state.rafId = requestAnimationFrame(animate);
    }

    function initialize() {
        initializeDOM();
        document.addEventListener('DOMContentLoaded', startCountdown);
    }

    initialize();
})();
