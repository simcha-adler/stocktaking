import { defineConfig } from '@playwright/test';

const port = 5199;

export default defineConfig({
    testDir: 'tests/e2e',
    testMatch: /.*\.spec\.js/,
    fullyParallel: false,
    workers: 1,
    retries: 0,
    reporter: 'line',
    outputDir: 'test-results',
    use: {
        channel: 'chrome',
        baseURL: `http://127.0.0.1:${port}`,
        headless: true,
        trace: 'off',
        screenshot: 'off',
        video: 'off',
        locale: 'he-IL',
    },
    webServer: {
        command: `npx vite --port ${port} --strictPort --host 127.0.0.1`,
        url: `http://127.0.0.1:${port}`,
        reuseExistingServer: false,
        timeout: 20000,
    },
});
