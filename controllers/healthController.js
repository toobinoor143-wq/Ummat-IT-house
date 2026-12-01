const mongoose = require("mongoose");

function getHealth(_req, res) {
  res.json({
    status: "ok",
    database: {
      status: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
      name: mongoose.connection.name || process.env.DB_NAME || "ummat_it_house",
    },
  });
}

module.exports = { getHealth };
