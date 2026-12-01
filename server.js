require("dotenv").config();

const mongoose = require("mongoose");
const app = require("./app");
const connectDatabase = require("./config/db");

const port = Number(process.env.PORT) || 5000;

async function startServer() {
  await connectDatabase();

  const server = app.listen(port, () => {
    console.log(`Backend server listening on port ${port}`);
  });

  server.on("error", (error) => {
    console.error("Backend server failed to start:", error.message);
    process.exitCode = 1;
  });

  let shuttingDown = false;
  const shutdown = (signal) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} received; closing server.`);
    server.close(async (error) => {
      try {
        await mongoose.disconnect();
      } finally {
        if (error) {
          console.error("Backend server failed to close cleanly:", error.message);
          process.exitCode = 1;
        }
      }
    });
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

startServer().catch((error) => {
  console.error("Backend startup failed:", error.message);
  process.exitCode = 1;
});
