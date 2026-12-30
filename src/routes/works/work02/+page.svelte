<script lang="ts">
    import { P5Canvas } from "svelte-p5";
    import type p5 from "p5";

    const sketch1 = (p: p5) => {
        p.setup = () => {
            p.createCanvas(p.windowWidth / 2, p.windowWidth / 3);
            p.frameRate(12);
            p.background(0);
        };

        p.draw = () => {
            p.noStroke();
            p.fill(p.random(255), p.random(127, 255), p.random(0, 127));
            p.circle(p.random(p.width), p.random(p.height), p.random(100));
        };
    };

    const sketch2 = (p: p5) => {
        const num = 50;

        let loc: p5.Vector[] = [];
        let vel: p5.Vector[] = [];
        let size: number[] = [];
        let color: number[][] = [];

        p.setup = () => {
            p.createCanvas(p.windowWidth / 2, p.windowWidth / 3);
            p.frameRate(60);

            for (let i = 0; i < num; i++) {
                loc.push(p.createVector(p.width / 2, p.height / 2));
                vel.push(p.createVector(p.random(-10, 10), p.random(-10, 10)));
                size.push(p.random(8, 30));
                color.push([p.random(255), p.random(255), p.random(255)]);
            }
        };

        let t = 0;
        p.draw = () => {
            p.background(30);
            p.noStroke();
            for (let i = 0; i < num; i++) {
                if (loc[i].x < 0 || p.width < loc[i].x) {
                    vel[i].x = -vel[i].x;
                }

                if (loc[i].y < 0 || p.height < loc[i].y) {
                    vel[i].y = -vel[i].y;
                }

                loc[i].x += vel[i].x;
                loc[i].y += vel[i].y;

                p.fill(color[i][0], color[i][1], color[i][2], 200);
                p.circle(loc[i].x, loc[i].y, size[i]);
            }
            t += 0.01;
        };
    };

    // 作品例「蛍の光」
    // 円の位置・速度・大きさ・色を配列で管理します。
    const sketch3 = (p: p5) => {
        const NUM = 100; // 蛍の数
        const SPEED = 0.55; // 飛ぶ速さ
        let loc: p5.Vector[] = []; // 円の中心の位置ベクトル
        let vel: p5.Vector[] = []; // 円の速度ベクトル
        let sizes: number[] = []; // 円の大きさ
        let colors: number[] = []; // 光の色（黄色の強さ）
        let phases: number[] = []; // 光るタイミングのずれ

        // setup：最初に1回だけ実行します。
        p.setup = () => {
            p.createCanvas(p.windowWidth / 2, p.windowWidth / 3);
            p.frameRate(60);
            p.noStroke();

            for (let i = 0; i < NUM; i++) {
                loc[i] = p.createVector(p.random(p.width), p.random(p.height));
                vel[i] = p.createVector(
                    p.random(-SPEED, SPEED),
                    p.random(-SPEED, SPEED),
                );
                sizes[i] = p.random(2, 4.5);
                colors[i] = p.random(195, 235);
                phases[i] = p.random(p.TWO_PI);
            }
        };

        // draw：少しずつ位置を変えて描くことをくりかえします。
        p.draw = () => {
            p.background(7, 22, 33);

            for (let i = 0; i < NUM; i++) {
                // 進む向きを少しずつ変えると、ふわふわと漂う動きになります。
                vel[i].x += p.sin(p.frameCount * 0.012 + phases[i]) * 0.008;
                vel[i].y += p.cos(p.frameCount * 0.015 + phases[i]) * 0.008;
                vel[i].limit(SPEED);
                loc[i].add(vel[i]);

                // 端まで来たら跳ね返ります。
                const radius = sizes[i] / 2;
                if (loc[i].x < radius || loc[i].x > p.width - radius) {
                    vel[i].x *= -1;
                }
                if (loc[i].y < radius || loc[i].y > p.height - radius) {
                    vel[i].y *= -1;
                }

                // sinの値で明るさをゆっくり増減させます。
                // phases[i]で、1匹ずつ違うタイミングで光るようにしています。
                const glowStrength =
                    (p.sin(p.frameCount * 0.025 + phases[i]) + 1) / 2;

                // 透明な大きい円と、小さな明るい円を重ねて光を表現します。
                p.fill(colors[i], 237, 139, glowStrength * 5);
                p.circle(loc[i].x, loc[i].y, sizes[i] * 8);
                p.fill(colors[i], 237, 139, glowStrength * 18);
                p.circle(loc[i].x, loc[i].y, sizes[i] * 4);
                p.fill(233, 248, 178, glowStrength * 220);
                p.circle(loc[i].x, loc[i].y, sizes[i]);
            }
        };
    };

    const sketch4 = (p: p5) => {
        let img: p5.Image;
        p.setup = async () => {
            img = await p.loadImage("/dorucha.jpg");
            img.resize(p.windowWidth / 2, 0);
            p.createCanvas(img.width, img.height);
        };

        p.draw = () => {
            p.background(0);
            let r = (p.mouseX / p.width) * 255;
            let g = (p.mouseY / p.height) * 255;
            let b = 255 - (p.mouseX / p.width) * 255;
            p.tint(r, g, b);
            p.image(img, 0, 0);
        };
    };

    const sketch5 = (p: p5) => {
        let img: p5.Image;
        p.setup = async () => {
            img = await p.loadImage("/keshiki.jpg");
            img.resize(p.windowWidth / 2, 0);
            p.createCanvas(img.width, img.height);
            p.frameRate(60);
        };

        p.draw = () => {
            p.noStroke();
            for (let i = 0; i < 200; i++) {
                const x = p.random(img.width);
                const y = p.random(img.height);

                const [r, g, b] = img.get(x, y);
                p.colorMode(p.RGB, 255);
                const c = p.color(r, g, b);
                p.colorMode(p.HSB, 360, 100, 100, 100);

                p.fill(
                    p.hue(c) +
                        p.map(x, 0, p.width, -10, 10) +
                        p.map(y, 0, p.height, -10, 10),
                    p.saturation(c),
                    p.brightness(c),
                    80,
                );
                p.circle(x, y, 10);
            }
        };
    };

    const sketch6 = (p: p5) => {
        let loc: p5.Vector;
        p.setup = () => {
            p.createCanvas(p.windowWidth / 2, p.windowWidth / 3);

            loc = p.createVector(0, 0);
            p.frameRate(60);
        };

        let t = 0;
        const R = 30;
        p.draw = () => {
            let v = p.createVector(-R * p.sin(t * p.PI), R * p.cos(t * p.PI));

            loc.x = p.mouseX + v.x + p.noise(loc.x, (loc.y * R) / 2, t);
            loc.y = p.mouseY + v.y + p.noise(loc.x, (loc.y * R) / 2, t);

            p.noStroke();
            p.fill(255 * p.noise(loc.x, t), 255 * p.noise(loc.y, t), 0);
            p.circle(loc.x, loc.y, 5);

            t += 0.05;
        };
    };

    const sketch7 = (p: p5) => {
        let img: p5.Image;
        p.setup = async () => {
            img = await p.loadImage("/nagashime.jpeg");
            img.resize(p.windowWidth / 4, 0);
            p.createCanvas(p.windowWidth / 2, img.height * 2);
            p.noLoop();
        };

        let flag = false;
        p.draw = () => {
            p.background(0);
            p.noStroke();
            for (let i = 0; i < 3000; i++) {
                const x = p.random(img.width);
                const y = p.random(img.height);

                const [r, g, b] = img.get(x, y);
                p.fill(r, g, b, 127);
                // p.rotate(p.random(0, 2) * p.PI)
                p.rect(
                    x + p.width / 4,
                    y + p.height / 2 - img.height / 2,
                    p.map(p.saturation([r, g, b]), 0, 100, 10, 30),
                );
            }
        };

        p.mouseClicked = (e) => {
            flag = true;
        };
    };

    const sketch8 = (p: p5) => {
        let colors: [number, number, number][] = [];
        const num = 20;
        p.setup = () => {
            p.createCanvas(p.windowWidth / 2, p.windowWidth / 3);
            p.frameRate(60);
            p.rectMode(p.CENTER);
            p.colorMode(p.HSB, 360, 100, 100);

            for (let i = 0; i < num; i++) {
                colors.push([(i * 180) / num, 100, 100]);
            }
        };

        let t = 0;
        let pause = false;
        p.draw = () => {
            p.noStroke();
            p.background(20, 127);

            for (let i = 0; i < num; i++) {
                let theta = t + (2 * p.sin((2 * p.PI * i) / num)) / num;
                p.fill(...colors[i]);
                p.push();

                p.translate(
                    p.width / 2 + (p.width * p.sin(theta * p.PI)) / 4,
                    p.height / 2,
                );
                p.rotate(p.sin(theta * p.PI) * p.PI);
                p.rect(0, 0, 5, 2 * p.sqrt(p.height ** 2 + p.width ** 2));
                p.pop();
            }

            if (!pause) {
                t += 1 / 100;
            }
        };

        p.mouseClicked = () => {
            pause = !pause;
        };
    };

    const sketch9 = (p: p5) => {
        const drawCircle = (
            x: number,
            y: number,
            rmin: number,
            rmax: number,
        ) => {
            const rcolor = p.random(360);
            for (let r = rmin; r < rmax; r += 5) {
                p.noFill();
                p.stroke((rcolor + p.noise(x, y, r * 0.2) * 360) % 360, 60, 80);
                p.circle(x, y, r);
            }
        };

        p.setup = () => {
            p.createCanvas(p.windowWidth / 2, p.windowWidth / 3);
            p.colorMode(p.HSB, 360, 100, 100);
            p.pixelDensity(4); // 高画質化
            p.frameRate(60);
        };

        p.draw = () => {
            drawCircle(
                p.random(p.width),
                p.random(p.height),

                p.random(100),
                p.random(100, 200),
            );
        };

        p.keyPressed = () => {
            if (p.key === "s") {
                p.saveCanvas("sketch9", "jpg");
            }
        };
    };

    const sketch10 = (p: p5) => {
        let baseImage: p5.Image;
        let sImages: p5.Image[];

        const drawPictset = (
            imgIndex: number,
            x: number,
            y: number,
            r: number,
        ) => {
            for (let i = 0; i < 3 * r ** 2; i++) {
                const xi = p.randomGaussian(x, r);
                const yi = p.randomGaussian(y, r);
                const c = sImages[imgIndex].get(xi, yi);
                baseImage.set(xi, yi, c);
            }
        };

        p.setup = async () => {
            p.createCanvas(p.windowWidth / 2, p.windowWidth / 3);

            baseImage = await p.loadImage("/src/lib/assets/imgtras/night.jpg");

            const urls = import.meta.glob<string>(
                "/src/lib/assets/imgtras/*.{jpg,jpeg,png,webp}",
                { eager: true, query: "?url", import: "default" },
            );
            sImages = await Promise.all(
                Object.values(urls).map((url) => p.loadImage(url)),
            );

            baseImage.resize(p.width, p.height);
            sImages.map((i) => {
                i.resize(p.width, p.height);
            });

            for (let i = 0; i < sImages.length; i++) {
                drawPictset(
                    i,
                    p.random(baseImage.width),
                    p.random(baseImage.height),
                    sImages[i].width / 3,
                );
            }

            baseImage.updatePixels();
            p.image(baseImage, 0, 0);
        };
    };

    const sketch11 = (p: p5) => {
        let baseimg: p5.Image;
        let colorlist: number[][] = [
            [240, 240, 0],
            [140, 140, 0],
            [100, 100, 255],
            [20, 30, 80],
        ];

        p.setup = async () => {
            p.createCanvas(p.windowWidth / 2, p.windowWidth / 3);

            baseimg = await p.loadImage("/src/lib/assets/imgtras/tree.jpg");
            baseimg.resize(p.width, p.height);
            p.frameRate(10);
        };

        const findColor = (c: number[]) => {
            let minC: number[] | undefined;
            let mind = Infinity;

            colorlist.map((cc) => {
                const d = cc.reduce(
                    (sum, val, i) => sum + (val - c[i]) ** 2,
                    0,
                );
                if (d < mind) {
                    mind = d;
                    minC = cc;
                }
            });

            return minC;
        };

        const generateColorlist = (t: number) => {
            colorlist.forEach((c, i) => {
                for (let j = 0; j < 3; j++) {
                    const noise = 2 * p.noise(i, j, t) - 1;
                    c[j] = (c[j] +  20 * noise) % 255;
                }
            });
        };

        const R = 3;
        let t = 0;
        p.draw = () => {
            p.noStroke();
            generateColorlist(t);
            for (let x = 0; x < p.width; x += R) {
                for (let y = 0; y < p.height; y += R) {
                    const color = findColor(baseimg.get(x, y));
                    if (color) {
                        p.fill(color[0], color[1], color[2]);
                        p.ellipse(x, y, R);
                    }
                }
            }
            t += 0.01;
        };
    };
</script>

<h1>Study</h1>

<span style="width: 800px;">
    <p style="color: #aaa">2026/12/12</p>
    こちらで学びました。<br />
    <a href="https://yoppa.org/sfc-design26/04_sfc-design-web.html">
        SFC – デザインとプログラミング2026 動きを生みだす –
        アニメーションとベクトル
    </a>
</span>

<br /><br />

<P5Canvas sketch={sketch1} />
<P5Canvas sketch={sketch2} />
<P5Canvas sketch={sketch3} />
<P5Canvas sketch={sketch4} />
<P5Canvas sketch={sketch5} />

<br /><br />

<h1>My works</h1>
<P5Canvas sketch={sketch6} />
<P5Canvas sketch={sketch7} />
<P5Canvas sketch={sketch8} />
<P5Canvas sketch={sketch9} />
<P5Canvas sketch={sketch10} />
<P5Canvas sketch={sketch11} />
