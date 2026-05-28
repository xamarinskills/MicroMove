import React from 'react';
import SwaggerUI from 'swagger-ui-react';
import 'swagger-ui-react/swagger-ui.css';

const SwaggerDocs = () => {
  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 py-20 px-4 pt-32">
      <div className="max-w-6xl mx-auto">
        <div className="mb-10 flex flex-col items-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent mb-4 text-center">
            MicroMove API Documentation
          </h1>
          <p className="text-slate-400 text-center max-w-2xl">
            Interactive Swagger documentation mapping our application's Javascript service abstractions directly to Supabase PostgREST structures. This allows developers to inspect, trace, and test our backend flows.
          </p>
        </div>
        
        {/* Swagger UI Container with custom dark mode styling overrides */}
        <div className="bg-slate-800 rounded-3xl p-8 shadow-2xl ring-1 ring-slate-700 overflow-hidden swagger-dark-theme-wrapper">
          <SwaggerUI url="/api/swagger.json" />
        </div>
      </div>

      {/* Global styles to force Swagger UI into a readable dark mode since it defaults to light */}
      <style dangerouslySetInnerHTML={{__html: `
        .swagger-dark-theme-wrapper .swagger-ui {
          color: #e2e8f0;
          font-family: inherit;
        }
        .swagger-dark-theme-wrapper .swagger-ui .info h1, 
        .swagger-dark-theme-wrapper .swagger-ui .info h2, 
        .swagger-dark-theme-wrapper .swagger-ui .info h3, 
        .swagger-dark-theme-wrapper .swagger-ui .info h4, 
        .swagger-dark-theme-wrapper .swagger-ui .info h5 {
          color: #f8fafc;
        }
        .swagger-dark-theme-wrapper .swagger-ui .info p,
        .swagger-dark-theme-wrapper .swagger-ui .info li,
        .swagger-dark-theme-wrapper .swagger-ui .opblock .opblock-summary-description {
          color: #cbd5e1;
        }
        .swagger-dark-theme-wrapper .swagger-ui .opblock {
          background: rgba(30, 41, 59, 0.5);
          border: 1px solid rgba(51, 65, 85, 0.8);
          border-radius: 8px;
        }
        .swagger-dark-theme-wrapper .swagger-ui .opblock-summary-path {
          color: #f8fafc;
        }
        .swagger-dark-theme-wrapper .swagger-ui .opblock-summary-method {
          border-radius: 6px;
        }
        .swagger-dark-theme-wrapper .swagger-ui section.models {
          border: 1px solid rgba(51, 65, 85, 0.8);
          border-radius: 8px;
          background: rgba(30, 41, 59, 0.5);
        }
        .swagger-dark-theme-wrapper .swagger-ui section.models h4 {
          color: #f8fafc;
        }
        .swagger-dark-theme-wrapper .swagger-ui .scheme-container {
          background: transparent;
          box-shadow: none;
        }
        .swagger-dark-theme-wrapper .swagger-ui .btn {
          color: #94a3b8;
          border-color: #475569;
        }
      `}} />
    </div>
  );
};

export default SwaggerDocs;
