// netlify/functions/api.js
// Wraps the compiled Express app as a Netlify serverless function.
// Netlify calls handler(event, context) for every request to /.netlify/functions/api/*
// The [[redirects]] in netlify.toml rewrites /api/* → this function so
// the frontend sees clean paths like /api/auth/signup.

'use strict';

const serverless = require('serverless-http');
const { createApp }  = require('../../dist/app');

const app     = createApp();
const handler = serverless(app);

module.exports = { handler };
