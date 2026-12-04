// Copyright 2026 Joseph Christopher King
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

const express = require('express');
const app = express();

const PORT = process.env.PORT || 3000;

// Built-in middleware to parse incoming JSON payloads
app.use(express.json());

// Health Check Endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'online',
    message: 'Container API is running successfully.',
    timestamp: new Date().toISOString()
  });
});

// Sample Data Endpoint
app.get('/api/v1/status', (req, res) => {
  res.status(200).json({
    environment: process.env.NODE_ENV || 'development',
    uptime: process.uptime(),
    features: ['json-parsing', 'health-check']
  });
});

// 404 Catch-All Middleware
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global Error Handling Middleware
app.use((err, req, res, _next) => {
  console.error('Unhandled Error:', err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// Start the server
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`==================================================`);
  console.log(`oci-node server started on port ${PORT}`);
  console.log(`Local URL: http://localhost:${PORT}`);
  console.log(`==================================================\n`);
  console.log(`Placeholder Express REST API for https://github.com/joeckr/oci-node`);
});

// Graceful shutdown handling for container orchestrators
const shutdown = (signal) => {
  console.log(`Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
