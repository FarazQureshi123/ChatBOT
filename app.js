const express = require("express");
const path = require("path");

const app = express();

// Serve the frontend from the sibling frontend/public directory
const publicDir = path.join(__dirname, "..", "..", "frontend", "public");
app.use(express.static(publicDir));

// Root route serves the chat UI
app.get("/", (req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

module.exports = app;