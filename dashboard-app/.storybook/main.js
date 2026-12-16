import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const python = fileURLToPath(new URL('../venv/bin/python', import.meta.url));
const renderer = fileURLToPath(new URL('./render_components.py', import.meta.url));
const macros = fileURLToPath(new URL('../templates/_macros.html', import.meta.url));
const fixtureId = 'virtual:dashboard-components';

/** @type { import('@storybook/html-vite').StorybookConfig } */
const config = {
  "stories": [
    "../stories/**/*.stories.@(js|jsx|mjs|ts|tsx)"
  ],
  "addons": [],
  "framework": "@storybook/html-vite",
  staticDirs: [{ from: '../static/fonts', to: '/static/fonts' }],
  viteFinal(config) {
    (config.plugins ??= []).push({
      name: 'dashboard-jinja-fixtures',
      resolveId(id) {
        if (id === fixtureId) return `\0${id}`;
      },
      load(id) {
        if (id !== `\0${fixtureId}`) return;
        this.addWatchFile(renderer);
        this.addWatchFile(macros);
        const html = execFileSync(python, [renderer], { encoding: 'utf8' });
        return `export default ${html}`;
      },
    });
    return config;
  },
};
export default config;