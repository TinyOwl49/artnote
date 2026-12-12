import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// GitHub Pages では https://<user>.github.io/<repo>/ で配信されるため、
// ビルド時に環境変数でベースパスとオリジンを渡す（ワークフローで設定）
const base = (process.env.BASE_PATH ?? '') as '' | `/${string}`;
const origin = process.env.ORIGIN || undefined;

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// 全ページを静的HTMLとして build/ に書き出す
			adapter: adapter({
				pages: 'build',
				assets: 'build',
				fallback: '404.html'
			}),

			paths: {
				base,
				origin
			}
		})
	]
});
