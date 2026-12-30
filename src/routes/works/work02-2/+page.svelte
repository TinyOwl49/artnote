<script lang="ts">
    import { P5Canvas } from "svelte-p5";
    import type p5 from "p5";

    const sketch1 = (p: p5) => {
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
                    const noise = p.noise(i, j, t);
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

<br /><br />

<P5Canvas sketch={sketch1} />
