// Import the express module
const express = require('express');

// Create an instance of the Express application
const app = express();

// Define the port to run the server on
// It uses the environment variable PORT if available, otherwise defaults to 3000
const port = process.env.PORT || 3000;

// Define a route handler for the root path ('/')
// This function runs when a GET request is made to http://localhost:3000/
app.get('/', (req, res) => {
  // Send the "Hello World!" text as the response
  res.send('Hello World!');
});

// Start the server and listen for connections
app.listen(port, () => {
  console.log(`Express server listening at http://localhost:${port}`);
});