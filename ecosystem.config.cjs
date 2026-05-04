module.exports = {
  apps: [
    {
      name: "aicontroller",
      script: "npm",
      args: "run start:prod",
      env: {
        NODE_ENV: "production",
        PORT: 3001
      }
    }
  ]
};