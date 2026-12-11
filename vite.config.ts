import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

/**
 * Inlines the main entry stylesheet (assets/index-*.css) directly into
 * dist/index.html during production builds to eliminate render-blocking CSS
 * requests while keeping lazy CSS chunks (e.g., dayMode.css) external.
 */
function inlineMainCssPlugin(): Plugin {
  return {
    name: 'inline-main-css',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const htmlAsset = bundle['index.html'];
      if (!htmlAsset || htmlAsset.type !== 'asset' || typeof htmlAsset.source !== 'string') {
        return;
      }

      let html = htmlAsset.source;
      const linkRegex = /<link\s+[^>]*rel="stylesheet"[^>]*href="([^"]*assets\/index-[^"]+\.css)"[^>]*\/?>/gi;
      const inlinedFiles: string[] = [];

      html = html.replace(linkRegex, (match, href: string) => {
        const assetKey = href.replace(/^\//, '');
        const cssAsset = bundle[assetKey];
        if (!cssAsset || cssAsset.type !== 'asset') {
          return match;
        }
        const rawCss =
          typeof cssAsset.source === 'string'
            ? cssAsset.source
            : Buffer.from(cssAsset.source).toString('utf8');
        const safeCss = rawCss.replace(/<\/style/gi, '<\\/style');
        inlinedFiles.push(assetKey);
        return `<style data-vite-inline>${safeCss}</style>`;
      });

      htmlAsset.source = html;
      for (const file of inlinedFiles) {
        delete bundle[file];
      }
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss(), inlineMainCssPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'motion/react',
        'lucide-react',
        'd3',
        'recharts',
        'three',
        'lottie-web',
      ],
    },
    esbuild: {
      legalComments: 'none',
    },
    build: {
      sourcemap: false,
      modulePreload: {
        polyfill: false,
        resolveDependencies(_filename, deps) {
          return deps.filter(
            (dep) =>
              !dep.includes('vendor-motion') &&
              !dep.includes('dayMode') &&
              !dep.includes('vendor-three') &&
              !dep.includes('vendor-d3') &&
              !dep.includes('vendor-charts') &&
              !dep.includes('vendor-lottie') &&
              !dep.includes('ThreeDHero') &&
              !dep.includes('ProjectsShowcaseEngine') &&
              !dep.includes('ProjectsEditorialViews') &&
              !dep.includes('ProjectFullCaseStudyModal') &&
              !dep.includes('ArticlesShowcaseEngine') &&
              !dep.includes('LiveCodingProfilesSection') &&
              !dep.includes('TestimonialsShowcase') &&
              !dep.includes('WelcomeOverlay') &&
              !dep.includes('ProjectPerformanceDashboard') &&
              !dep.includes('ProjectRechartsMetricsPanel') &&
              !dep.includes('AboutBiographyTimeline') &&
              !dep.includes('ArticleMonographCard') &&
              !dep.includes('CodingProfileSpotlightCard') &&
              !dep.includes('SkillsArchitectureShowcase') &&
              !dep.includes('TechProficiencyHeatmap') &&
              !dep.includes('ToolsEcosystemWorkbench') &&
              !dep.includes('ExperienceEducationShowcase') &&
              !dep.includes('CertificationsAchievementsShowcase') &&
              !dep.includes('AdminDashboard') &&
              !dep.includes('AdminLogin') &&
              !dep.includes('RecruiterDemoGate') &&
              !dep.includes('AIPortfolioChat') &&
              !dep.includes('DeveloperTerminalModal') &&
              !dep.includes('CodeExplorer') &&
              !dep.includes('DatabaseERD') &&
              !dep.includes('ArchitectureDiagram') &&
              !dep.includes('backendCode')
          );
        },
      },
      cssCodeSplit: true,
      minify: 'esbuild',
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('three') || id.includes('@react-three')) {
                return 'vendor-three';
              }
              if (id.includes('d3-') || id.includes('/d3/')) {
                return 'vendor-d3';
              }
              if (id.includes('recharts') || id.includes('victory-vendor')) {
                return 'vendor-charts';
              }
              if (id.includes('lucide-react')) {
                return 'vendor-lucide';
              }
              if (id.includes('motion')) {
                return 'vendor-motion';
              }
              if (id.includes('lottie-web')) {
                return 'vendor-lottie';
              }
              if (id.includes('react') || id.includes('react-dom')) {
                return 'vendor-react';
              }
            }
          },
        },
      },
      chunkSizeWarningLimit: 1200,
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: {
        ignored: [
          '**/src/data/db.json',
          '**/src/data/*.json',
          '**/db.json',
          '**/api/**',
          '**/dist/**',
          '**/logs/**'
        ],
      },
    },
  };
});
