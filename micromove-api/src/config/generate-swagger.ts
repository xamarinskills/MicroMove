import fs from 'fs';
import path from 'path';
import swaggerJsdoc from 'swagger-jsdoc';
import { swaggerOptions } from './swagger';

console.log('Generating Swagger spec at build time...');

// Always parse TypeScript files during build generation
const spec = swaggerJsdoc({
  ...swaggerOptions,
  apis: ['./src/routes/**/*.ts'],
}) as any;

const outputPath = path.join(__dirname, 'swagger-spec.json');
fs.writeFileSync(outputPath, JSON.stringify(spec, null, 2), 'utf-8');

console.log('Swagger spec generated successfully at:', outputPath);
console.log('Total routes found:', Object.keys(spec.paths || {}).length);
