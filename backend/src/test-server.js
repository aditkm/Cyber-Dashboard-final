// A minimal server to test the environment

const express = require('express');
const app = express();
const PORT = 8081; // Using a different port to avoid conflicts

// A simple middleware function for testing
const simpleMiddleware = (req, res, next) => {
  console.log('Simple middleware was called!');
  next();
};

app.use(simpleMiddleware);

app.get('/', (req, res) => {
  res.send('Test server is working!');
});

app.listen(PORT, () => {
  console.log(`--- Test server running on http://localhost:${PORT} ---`);
});