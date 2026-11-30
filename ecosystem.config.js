// pm2 settings for the production server (Windows and Linux alike): `pm2 start ecosystem.config.js`.
// Run `npm run build` first. Keeps the site running in the background and restarts it if it crashes.
module.exports = {
  apps: [
    {
      name: "cinema",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000",
      env: { NODE_ENV: "production" },
    },
  ],
};
