// @ts-check
// `@type` JSDoc annotations allow editor autocompletion and type checking
// (when paired with `@ts-check`).
// There are various equivalent ways to declare your Docusaurus config.
// See: https://docusaurus.io/docs/api/docusaurus-config

import {themes as prismThemes} from 'prism-react-renderer';

// This runs in Node.js - Don't use client-side code here (browser APIs, JSX...)

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Curiosity Labs',
  tagline: 'Fun side projects, built for fun first and use second.',
  favicon: 'img/favicon-32.png',

  // Future flags, see https://docusaurus.io/docs/api/docusaurus-config#future
  future: {
    v4: true, // Improve compatibility with the upcoming Docusaurus v4
  },

  // Set the production url of your site here
  url: 'https://curiositybiz.github.io',
  // Set the /<baseUrl>/ pathname under which your site is served
  baseUrl: '/',

  // GitHub pages deployment config.
  organizationName: 'CuriosityBiz',
  projectName: 'CuriosityBiz.github.io',

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'throw',

  // /docs/** URLs from before the /projects reorg keep working (301).
  plugins: [
    [
      '@docusaurus/plugin-client-redirects',
      {
        redirects: [
          {
            from: '/docs/loci/how-it-uses-mem-core',
            to: '/projects/loci/architecture/how-it-uses-mem-core',
          },
        ],
        createRedirects(path) {
          if (
            path.startsWith('/projects') &&
            !path.startsWith('/projects/loci/architecture')
          ) {
            return [path.replace('/projects', '/docs')];
          }
          return [];
        },
      },
    ],
  ],

  themes: ['@docusaurus/theme-mermaid'],
  markdown: {
    mermaid: true,
  },

  // Even if you don't use internationalization, you can use this field to set
  // useful metadata like html lang. For example, if your site is Chinese, you
  // may want to replace "en" with "zh-Hans".
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          // Docs live under /projects (the projects catalog root).
          routeBasePath: 'projects',
          sidebarPath: './sidebars.js',
          editUrl: 'https://github.com/CuriosityBiz/CuriosityBiz.github.io/edit/main/',
        },
        blog: false,
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  // Fonts: Plus Jakarta Sans for display headings, Inter for body (Dyte recipe).
  headTags: [
    // Favicons generated from the Curiosity Labs mark (static/img/logo-mark.svg).
    {
      tagName: 'link',
      attributes: {rel: 'icon', type: 'image/png', sizes: '16x16', href: '/img/favicon-16.png'},
    },
    {
      tagName: 'link',
      attributes: {rel: 'icon', type: 'image/png', sizes: '32x32', href: '/img/favicon-32.png'},
    },
    {
      tagName: 'link',
      attributes: {rel: 'icon', type: 'image/png', sizes: '48x48', href: '/img/favicon-48.png'},
    },
    {
      tagName: 'link',
      attributes: {rel: 'apple-touch-icon', sizes: '180x180', href: '/img/apple-touch-icon.png'},
    },
    {
      tagName: 'link',
      attributes: {rel: 'preconnect', href: 'https://fonts.googleapis.com'},
    },
    {
      tagName: 'link',
      attributes: {rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: 'anonymous'},
    },
    {
      tagName: 'link',
      attributes: {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap',
      },
    },
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      // Social card (also feeds OG/Twitter metadata)
      image: 'img/og-image.png',
      colorMode: {
        defaultMode: 'light',
        disableSwitch: false,
        respectPrefersColorScheme: true,
      },
      navbar: {
        title: 'Curiosity Labs',
        logo: {
          alt: 'Curiosity Labs logo',
          src: 'img/logo-mark.svg',
          srcDark: 'img/logo-mark-dark.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'showcaseSidebar',
            position: 'left',
            label: 'Projects',
          },
          {
            href: 'https://github.com/CuriosityBiz',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Projects',
            items: [
              {
                label: 'mem-core',
                to: '/projects/mem-core',
              },
              {
                label: 'loci',
                to: '/projects/loci',
              },
            ],
          },
          {
            title: 'More',
            items: [
              {
                label: 'GitHub',
                href: 'https://github.com/CuriosityBiz',
              },
            ],
          },
        ],
        copyright: `Curiosity Labs © ${new Date().getFullYear()}. Built with Docusaurus.`,
      },
      // Mermaid: base theme in the site palette so diagrams match the cards.
      // useMaxWidth makes every diagram svg width:100% (fluid on mobile).
      mermaid: {
        theme: {light: 'base', dark: 'base'},
        options: {
        useMaxWidth: true,
        themeVariables: {
          fontFamily:
            "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif",
          primaryColor: '#eaf0ff',
          primaryTextColor: '#1b1f23',
          primaryBorderColor: '#2160fd',
          lineColor: '#8a94a6',
          secondaryColor: '#fdeae5',
          secondaryBorderColor: '#f13e1b',
          tertiaryColor: '#f9f9f9',
          clusterBkg: '#f4f5f7',
          clusterBorder: '#c9ced6',
          edgeLabelBackground: '#f9f9f9',
          fontSize: 21,
        },
        flowchart: {
          useMaxWidth: true,
          htmlLabels: true,
          curve: 'basis',
          padding: 12,
          nodeSpacing: 20,
          rankSpacing: 36,
          wrappingWidth: 150,
        },
        },
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
      },
    }),
};

export default config;