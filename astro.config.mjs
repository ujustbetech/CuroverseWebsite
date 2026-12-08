// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  vite: {
    server: {
      // Dev only: Astro can't run PHP, so send the waitlist POST to the local PHP rig
      // (local-test/docker-compose.yml, service web-dev). Mail lands in Mailpit :8025.
      proxy: { '/waitlist.php': { target: 'http://localhost:8081', changeOrigin: true } },
    },
  },
});
