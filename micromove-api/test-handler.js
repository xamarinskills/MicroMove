// test-handler.js
// Directly invokes the Netlify function handler locally to see if it throws any exceptions.

const { handler } = require('./netlify/functions/api');

async function run() {
  console.log('Invoking handler for GET /health...');
  try {
    const response = await handler({
      path: '/health',
      httpMethod: 'GET',
      headers: {},
      queryStringParameters: {}
    }, {});
    console.log('Response:', response);
  } catch (error) {
    console.error('CRASH DETECTED:', error);
  }
}

run();
