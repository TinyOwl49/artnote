<script lang="ts">
    import { onDestroy, tick } from "svelte";
    import { P5Canvas } from "svelte-p5";
    import type p5 from "p5";

    const R = 3; // ドットの大きさ
    const MAX_SIZE = 960; // 出力動画の長辺の上限
    const FPS = 30;
    const COLOR_INTERVAL = 100; // 色を変化させる間隔(ミリ秒)
    const BASE_COLORS = [
        [240, 240, 0],
        [140, 140, 0],
        [100, 100, 255],
        [20, 30, 80],
    ];

    let video: HTMLVideoElement;
    let fileInput: HTMLInputElement;
    let cameraStream: MediaStream | null = $state.raw(null);
    let startingCamera = $state(false);
    type Facing = "user" | "environment"; // 内カメラ | 外カメラ
    let facing: Facing = $state("user");
    let canSwitch = $state(false);
    let sketchP: p5 | undefined = $state();
    let videoUrl = $state("");
    let fileName = "";
    let loaded = $state(false);
    let converting = $state(false);
    let progress = $state(0);
    let message = $state("");
    let result: { url: string; name: string } | null = $state(null);
    let recorder: MediaRecorder | undefined;
    let destroyed = false;

    let resetColors = () => {};

    const sketch1 = (p: p5) => {
        let colorlist = BASE_COLORS.map((c) => [...c]);
        let t = 0;
        let lastColorTime = 0;

        // 1ピクセル = 1ドット の縮小バッファ
        const buf = document.createElement("canvas");
        const bufCtx = buf.getContext("2d", { willReadFrequently: true })!;

        p.setup = () => {
            p.pixelDensity(1); // 画面の解像度によらず出力サイズを一定にする
            p.createCanvas(640, 360);
            p.background(20);
            p.frameRate(FPS);
            sketchP = p;
        };

        resetColors = () => {
            colorlist = BASE_COLORS.map((c) => [...c]);
            t = 0;
            lastColorTime = p.millis();
        };

        const findColor = (r: number, g: number, b: number) => {
            let minC = colorlist[0];
            let mind = Infinity;
            for (const c of colorlist) {
                const d = (c[0] - r) ** 2 + (c[1] - g) ** 2 + (c[2] - b) ** 2;
                if (d < mind) {
                    mind = d;
                    minC = c;
                }
            }
            return minC;
        };

        const generateColorlist = (t: number) => {
            colorlist.forEach((c, i) => {
                for (let j = 0; j < 3; j++) {
                    const noise = p.noise(i, j, t);
                    c[j] = (c[j] + 20 * noise) % 255;
                }
            });
        };

        p.draw = () => {
            if (!loaded || video.readyState < 2) return;

            if (p.millis() - lastColorTime >= COLOR_INTERVAL) {
                generateColorlist(t);
                t += 0.01;
                lastColorTime = p.millis();
            }

            const w = Math.ceil(p.width / R);
            const h = Math.ceil(p.height / R);
            if (buf.width !== w || buf.height !== h) {
                buf.width = w;
                buf.height = h;
            }

            // 縮小して描く → 各ピクセルを一番近い色に置き換える
            bufCtx.save();
            if (cameraStream && facing === "user") {
                // 内カメラは鏡のように左右反転させる
                bufCtx.translate(w, 0);
                bufCtx.scale(-1, 1);
            }
            bufCtx.drawImage(video, 0, 0, w, h);
            bufCtx.restore();
            const img = bufCtx.getImageData(0, 0, w, h);
            const px = img.data;
            for (let i = 0; i < px.length; i += 4) {
                const c = findColor(px[i], px[i + 1], px[i + 2]);
                px[i] = c[0];
                px[i + 1] = c[1];
                px[i + 2] = c[2];
            }
            bufCtx.putImageData(img, 0, 0);

            // ぼかさずに R 倍へ拡大する
            const ctx = p.drawingContext as CanvasRenderingContext2D;
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(buf, 0, 0, w * R, h * R);
        };
    };

    const clearResult = () => {
        if (result) URL.revokeObjectURL(result.url);
        result = null;
    };

    const onSelect = (e: Event & { currentTarget: HTMLInputElement }) => {
        const file = e.currentTarget.files?.[0];
        if (!file) return;
        stopCamera();
        clearResult();
        if (videoUrl) URL.revokeObjectURL(videoUrl);
        loaded = false;
        message = "";
        fileName = file.name.replace(/\.[^.]+$/, "");
        videoUrl = URL.createObjectURL(file);
    };

    const stopCamera = () => {
        if (!cameraStream) return;
        cameraStream.getTracks().forEach((track) => track.stop());
        cameraStream = null;
        video.srcObject = null;
        loaded = false;
        sketchP?.background(20);
    };

    // 開始できたら true を返す。exact なら指定した向きのカメラ以外は使わない
    const startCamera = async (next: Facing, exact = false) => {
        if (startingCamera || converting) return false;
        message = "";
        if (!navigator.mediaDevices?.getUserMedia) {
            message =
                "カメラを使えません。https または localhost で開いてください。";
            return false;
        }
        startingCamera = true;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: exact ? { exact: next } : { ideal: next },
                    width: { ideal: 1280 },
                    height: { ideal: 720 },
                },
                audio: false,
            });
            // 許可を待っている間にページを離れた場合
            if (destroyed) {
                stream.getTracks().forEach((track) => track.stop());
                return false;
            }

            // 選択中の動画ファイルを片付けてからカメラに切り替える
            loaded = false;
            clearResult();
            if (videoUrl) URL.revokeObjectURL(videoUrl);
            videoUrl = "";
            fileInput.value = "";
            await tick();

            // カメラが抜かれたり、許可が取り消されたりした場合
            stream.getVideoTracks()[0].addEventListener("ended", () => {
                if (cameraStream !== stream) return;
                stopCamera();
                message = "カメラの接続が切れました。";
            });
            facing = next;
            cameraStream = stream;
            video.srcObject = stream;

            // カメラの台数は、許可された後でないと正しく取れない
            const devices = await navigator.mediaDevices
                .enumerateDevices()
                .catch(() => []);
            canSwitch =
                devices.filter((d) => d.kind === "videoinput").length > 1;
            return true;
        } catch (e) {
            const name = e instanceof DOMException ? e.name : "";
            message =
                name === "NotAllowedError"
                    ? "カメラの使用が許可されませんでした。ブラウザの設定を確認してください。"
                    : name === "NotFoundError" ||
                        name === "OverconstrainedError"
                      ? "カメラが見つかりませんでした。"
                      : name === "NotReadableError"
                        ? "カメラを開けませんでした。他のアプリが使っていないか確認してください。"
                        : `カメラを開始できませんでした: ${e instanceof Error ? e.message : e}`;
            return false;
        } finally {
            startingCamera = false;
        }
    };

    const switchCamera = async () => {
        if (!cameraStream || startingCamera) return;
        const prev = facing;
        // スマホは2台同時に開けないことが多いので、先に止める
        stopCamera();
        const ok = await startCamera(
            prev === "user" ? "environment" : "user",
            true,
        );
        if (ok || destroyed) return;

        // 切り替えられなければ元のカメラに戻す
        const reason = message;
        if (await startCamera(prev))
            message = `カメラを切り替えられませんでした。${reason}`;
    };

    // キャンバスを映像の縦横比に合わせる
    const fitCanvas = () => {
        if (!sketchP || !video.videoWidth) return;
        const { videoWidth: vw, videoHeight: vh } = video;
        const scale = Math.min(1, MAX_SIZE / Math.max(vw, vh));
        // H.264 は縦横とも偶数である必要がある
        const even = (v: number) =>
            Math.max(2, Math.round((v * scale) / 2) * 2);
        sketchP.resizeCanvas(even(vw), even(vh));
    };

    // スマホを回転させると、カメラ映像の縦横が途中で変わる
    const onResize = () => {
        if (loaded && cameraStream) fitCanvas();
    };

    const onLoaded = () => {
        if (!sketchP || !video.videoWidth) {
            onError();
            return;
        }
        fitCanvas();
        resetColors();
        loaded = true;
        void video.play().catch(() => {});
    };

    const onError = () => {
        if (!videoUrl) return;
        loaded = false;
        message =
            "この動画はブラウザで再生できませんでした。H.264 の mp4 に変換してから試してください。";
    };

    const once = (target: EventTarget, type: string) =>
        new Promise<void>((done) =>
            target.addEventListener(type, () => done(), { once: true }),
        );

    const convert = async () => {
        if (!sketchP || !loaded || converting || cameraStream) return;
        converting = true;
        progress = 0;
        message = "";
        clearResult();

        let stream: MediaStream | undefined;
        try {
            const mimeType = [
                "video/mp4;codecs=avc1.640028",
                "video/mp4",
                "video/webm;codecs=vp9",
                "video/webm",
            ].find((type) => MediaRecorder.isTypeSupported(type));
            if (!mimeType) throw new Error("録画に対応していないブラウザです");

            // 先頭に戻してから、再生しながら録画する
            video.pause();
            video.loop = false;
            const seeked = once(video, "seeked");
            video.currentTime = 0;
            await seeked;
            resetColors();

            const canvas = (sketchP.drawingContext as CanvasRenderingContext2D)
                .canvas;
            stream = canvas.captureStream(FPS);
            const chunks: Blob[] = [];
            const rec = new MediaRecorder(stream, {
                mimeType,
                videoBitsPerSecond: 12_000_000,
            });
            recorder = rec;
            rec.ondataavailable = (e) => {
                if (e.data.size) chunks.push(e.data);
            };
            const stopped = once(rec, "stop");
            const ended = once(video, "ended");
            rec.start(1000);
            await video.play();
            await Promise.race([ended, stopped]);
            if (rec.state !== "inactive") rec.stop();
            await stopped;
            if (destroyed) return;
            if (!video.ended || !chunks.length)
                throw new Error("録画が途中で止まりました");

            const ext = mimeType.startsWith("video/mp4") ? "mp4" : "webm";
            result = {
                url: URL.createObjectURL(new Blob(chunks, { type: mimeType })),
                name: `${fileName}-converted.${ext}`,
            };
        } catch (e) {
            message = `変換に失敗しました: ${e instanceof Error ? e.message : e}`;
        } finally {
            if (recorder && recorder.state !== "inactive") recorder.stop();
            recorder = undefined;
            stream?.getTracks().forEach((track) => track.stop());
            converting = false;
            if (!destroyed) {
                video.loop = true;
                void video.play().catch(() => {});
            }
        }
    };

    // --- 全画面表示 ---
    let preview: HTMLDivElement;
    let nativeFull = $state(false); // ブラウザの全画面機能を使っている
    let pseudoFull = $state(false); // 使えないので、ページいっぱいに広げている
    const isFull = $derived(nativeFull || pseudoFull);
    let idle = $state(false); // しばらく操作がなければボタンとカーソルを隠す
    let idleTimer: ReturnType<typeof setTimeout> | undefined;

    const wake = () => {
        idle = false;
        clearTimeout(idleTimer);
        idleTimer = setTimeout(() => (idle = true), 2500);
    };

    const toggleFull = async () => {
        wake();
        if (pseudoFull) {
            pseudoFull = false;
        } else if (document.fullscreenElement) {
            await document.exitFullscreen().catch(() => {});
        } else if (loaded) {
            try {
                await preview.requestFullscreen();
            } catch {
                // iPhone の Safari などは video 以外を全画面にできない
                pseudoFull = true;
            }
        }
    };

    const onKeydown = (e: KeyboardEvent) => {
        if (e.key === "Escape") pseudoFull = false;
        if (e.key.toLowerCase() !== "f" || e.repeat) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        void toggleFull();
    };

    // ページいっぱいに広げている間は、後ろのページをスクロールさせない
    $effect(() => {
        if (!pseudoFull) return;
        document.documentElement.style.overflow = "hidden";
        return () => {
            document.documentElement.style.overflow = "";
        };
    });

    onDestroy(() => {
        clearTimeout(idleTimer);
        destroyed = true;
        if (recorder && recorder.state !== "inactive") recorder.stop();
        cameraStream?.getTracks().forEach((track) => track.stop());
        clearResult();
        if (videoUrl) URL.revokeObjectURL(videoUrl);
    });
</script>

<svelte:window onkeydown={onKeydown} />

<h1>Study</h1>

<label>
    動画を選択：
    <input
        bind:this={fileInput}
        type="file"
        accept="video/*"
        disabled={!sketchP || converting || startingCamera}
        onchange={onSelect}
    />
</label>

<button
    onclick={() => (cameraStream ? stopCamera() : startCamera(facing))}
    disabled={!sketchP || converting || startingCamera}
>
    {cameraStream ? "カメラを止める" : "カメラを使う"}
</button>

{#if cameraStream && canSwitch}
    <button onclick={switchCamera} disabled={startingCamera}>
        {facing === "user" ? "外カメラに切り替え" : "内カメラに切り替え"}
    </button>
{/if}

<button
    onclick={convert}
    disabled={!loaded || converting || startingCamera || !!cameraStream}
>
    {converting ? `変換中… ${Math.round(progress * 100)}%` : "変換する"}
</button>

{#if converting}
    <p>変換が終わるまで、このタブを表示したままにしてください。</p>
{/if}
{#if message}
    <p role="alert">{message}</p>
{/if}
{#if result}
    <a href={result.url} download={result.name}>{result.name} をダウンロード</a>
{/if}

<!-- 読み込み用。画面には出さない -->
<video
    bind:this={video}
    src={videoUrl || undefined}
    muted
    loop
    playsinline
    onloadeddata={onLoaded}
    onresize={onResize}
    onerror={onError}
    ontimeupdate={() => (progress = video.currentTime / video.duration || 0)}
></video>

<div
    class="preview"
    class:full={isFull}
    class:idle={isFull && idle}
    bind:this={preview}
    role="group"
    aria-label="プレビュー"
    onfullscreenchange={() =>
        (nativeFull = document.fullscreenElement === preview)}
    onpointermove={wake}
    onpointerdown={wake}
    ondblclick={toggleFull}
>
    <P5Canvas sketch={sketch1} />
    {#if loaded || isFull}
        <button
            class="full-button"
            onclick={toggleFull}
            ondblclick={(e) => e.stopPropagation()}
            aria-label={isFull ? "全画面を終了" : "全画面で表示"}
            title={isFull ? "全画面を終了 (f)" : "全画面で表示 (f)"}
        >
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                <path
                    d={isFull
                        ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"
                        : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"}
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                />
            </svg>
        </button>
    {/if}
</div>

<style>
    video {
        position: fixed;
        width: 1px;
        height: 1px;
        opacity: 0;
        pointer-events: none;
    }

    .preview {
        position: relative;
        max-width: 100%;
        touch-action: manipulation;
    }

    .preview :global(canvas) {
        max-width: 100%;
        height: auto !important;
    }

    .full-button {
        position: absolute;
        right: 8px;
        bottom: 8px;
        display: grid;
        place-items: center;
        width: 44px;
        height: 44px;
        padding: 0;
        border: none;
        border-radius: 8px;
        background: rgb(0 0 0 / 0.5);
        color: #fff;
        cursor: pointer;
        transition: opacity 0.2s;
    }

    .preview.full {
        position: fixed;
        inset: 0;
        z-index: 1000;
        max-width: none;
        background: #000;
    }

    /* 縦横比を保ったまま画面いっぱいに広げる */
    .preview.full :global(canvas) {
        width: 100% !important;
        height: 100% !important;
        max-width: none;
        object-fit: contain;
        image-rendering: pixelated;
    }

    .preview.full .full-button {
        right: calc(12px + env(safe-area-inset-right));
        bottom: calc(12px + env(safe-area-inset-bottom));
    }

    .preview.idle {
        cursor: none;
    }

    .preview.idle .full-button:not(:focus-visible) {
        opacity: 0;
    }
</style>
