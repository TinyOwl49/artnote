<script lang="ts">
    import { asset, resolve } from "$app/paths";
    import { page } from "$app/state";
    import type { LayoutProps } from "./$types";

    let { children }: LayoutProps = $props();

    const ogImage = $derived(new URL(asset("og-image.png"), page.url.origin).href);
</script>

<svelte:head>
    <title>Art note</title>
    <link rel="icon" href={asset("favicon.ico")} sizes="48x48" />
    <link rel="icon" type="image/png" href={asset("icon-192.png")} sizes="192x192" />
    <link rel="apple-touch-icon" href={asset("apple-touch-icon.png")} />

    <meta property="og:type" content="website" />
    <meta property="og:url" content={page.url.href} />
    <meta property="og:title" content="Art note" />
    <meta property="og:image" content={ogImage} />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content={ogImage} />
</svelte:head>

<main>
    {@render children()}
</main>

<footer>
    <a href={resolve("/")}>ホームに戻る？</a>
    <span>
        &copy; {new Date().getFullYear()} nekofukurouinu's mypage . All rights reserved.
    </span>
</footer>


<style>
    main {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 16px;
        font-family: "Zen Kaku Gothic New", sans-serif;
        font-weight: 400;
        font-style: normal;
        font-size: 1.3rem;
    }

    main :global(canvas) {
        display: block;
        margin-inline: auto;
    }

    footer {
        display: flex;
        justify-content: center;
        margin-top: 4rem;
        margin-bottom: 1rem;
        color: #aaa;
        font-size: 0.8rem;
        gap: 1rem;
    }

    :global(a) {
        color: lightskyblue;
    }
</style>
