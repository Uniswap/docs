// Local translation preview; untranslated navigation entries point to the source site.
module.exports = {
  title: 'Uniswap 开发者文档',
  tagline: 'Uniswap 开发者文档中文版本',
  url: 'https://localhost',
  baseUrl: '/',
  i18n: { defaultLocale: 'zh-CN', locales: ['zh-CN'] },
  onBrokenLinks: 'warn',
  favicon: 'img/favicon.svg',
  staticDirectories: ['static', 'generated-static'],
  presets: [
    ['classic', {
      docs: { routeBasePath: 'docs', sidebarPath: require.resolve('./sidebars.generated.cjs') },
      blog: false,
      theme: { customCss: require.resolve('./src/css/custom.css') },
    }],
  ],
  themeConfig: {
    navbar: { title: 'Uniswap 中文文档' },
    footer: {
      copyright: '本中文文档为非官方翻译，与 Uniswap 官方无关。',
      links: [{
        title: '翻译版本',
        items: [{
          label: '源文档提交 87ffacf（2026-12-31）',
          href: 'https://github.com/localdocs-org/uniswap/commit/87ffacf3b01ae5e6031afff049d4678b5785c451',
        }],
      }],
    },
  },
};
