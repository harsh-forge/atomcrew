// @ts-check
import { defineConfig } from 'astro/config'
import starlight from '@astrojs/starlight'
import { BASE_PATH, DESCRIPTION, PRODUCT, REPO_URL, SITE_ORIGIN } from './src/config.ts'
import { SIDEBAR } from './src/data/sidebar.ts'

// Landing page (src/pages) + docs (Starlight, src/content/docs/docs → /docs/...), served by GitHub Pages under BASE_PATH.
export default defineConfig({
  site: SITE_ORIGIN,
  base: BASE_PATH,
  trailingSlash: 'ignore',
  output: 'static',
  integrations: [
    starlight({
      title: PRODUCT,
      description: DESCRIPTION,
      logo: { src: '../packages/shared/src/logo-mark.svg', alt: '' },
      favicon: '/favicon.png',
      social: [{ icon: 'github', label: 'GitHub', href: REPO_URL }],
      editLink: { baseUrl: `${REPO_URL}/edit/HEAD/site/` },
      customCss: ['./src/styles/fonts.css', './src/styles/tokens.css', './src/styles/starlight.css'],
      components: {
        ThemeProvider: './src/components/starlight/ThemeProvider.astro',
        ThemeSelect: './src/components/starlight/ThemeSelect.astro',
        SocialIcons: './src/components/starlight/SocialIcons.astro',
      },
      sidebar: SIDEBAR,
      pagination: true,
      lastUpdated: false,
    }),
  ],
})
