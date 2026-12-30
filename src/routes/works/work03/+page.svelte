<script lang="ts">
    import { P5Canvas } from "svelte-p5";
    import type p5 from "p5";

    const sketch1 = (p: p5) => {
        type Particle = {
            x: number;
            y: number;
            vx: number;
            vy: number;
            alpha: number; // 現在の不透明度
            palpha: number; // 生まれた時の不透明度
            rate: number; // 1フレームで減る不透明度
        };

        const DIAMETER = 3;
        const MAX_PARTICLES = 2000; // 分裂で増えすぎないための上限

        let particles: Particle[] = [];

        const createParticle = (
            x: number,
            y: number,
            rate: number,
            alpha: number,
        ): Particle => ({
            x,
            y,
            vx: p.random(-1, 1),
            vy: p.random(-1, 1),
            alpha,
            palpha: alpha,
            rate,
        });

        const move = (pt: Particle): Particle => {
            const vx = pt.vx + 2 * p.noise(pt.x) - 1;
            const vy = pt.vy + 2 * p.noise(pt.y) - 1;
            return {
                ...pt,
                vx,
                vy,
                x: pt.x + vx,
                y: pt.y + vy,
                alpha: pt.alpha - pt.rate,
            };
        };

        const isAlive = (pt: Particle) => pt.alpha > 2;

        // 消える間際で、かつ十分な濃さで生まれた粒子だけが分裂する
        const shouldSplit = (pt: Particle) =>
            pt.alpha <= pt.palpha * 0.25 && pt.palpha > 10;

        const createChild = (pt: Particle) =>
            createParticle(pt.x, pt.y, pt.rate * 0.25, pt.palpha * 0.5);

        const show = (pt: Particle) => {
            p.noStroke();
            p.fill(0, 35, 25, pt.alpha);
            p.ellipse(pt.x, pt.y, DIAMETER);
        };

        p.setup = () => {
            p.createCanvas(p.windowWidth / 1.3, p.windowWidth / 2.3);
            p.background(100, 120, 230, 255);
        };

        p.draw = () => {
            if (p.mouseIsPressed) {
                particles.push(createParticle(p.mouseX, p.mouseY, 5, 75));
            }

            const moved = particles.map(move);
            moved.forEach(show);

            const children = moved.filter(shouldSplit).map(createChild);
            // 上限を超えたら古い粒子から捨てる
            particles = [...moved.filter(isAlive), ...children].slice(
                -MAX_PARTICLES,
            );
        };
    };

    const sketch2 = () => {};
</script>

<h1>Study</h1>

<span>
    参考：
    <a href="https://openprocessing.org/@u254781/1297448">
        particle ink + noise by aeon
    </a>
</span>
<P5Canvas sketch={sketch1} />
