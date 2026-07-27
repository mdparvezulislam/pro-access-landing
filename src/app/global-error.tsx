'use client';

import React from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset?: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          backgroundColor: '#020617',
          color: '#ffffff',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          margin: 0,
          padding: '24px',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            maxWidth: '440px',
            width: '100%',
            padding: '32px',
            borderRadius: '24px',
            backgroundColor: '#0f172a',
            border: '1px solid #1e293b',
            margin: 'auto',
          }}
        >
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>
            Something went wrong
          </h1>
          <p style={{ fontSize: '14px', color: '#94a3b8', marginBottom: '24px' }}>
            An unexpected error occurred. Please try reloading the application.
          </p>
          <button
            type="button"
            onClick={() => (reset ? reset() : window.location.reload())}
            style={{
              width: '100%',
              padding: '14px 24px',
              backgroundColor: '#f59e0b',
              color: '#020617',
              fontWeight: 'bold',
              border: 'none',
              borderRadius: '12px',
              cursor: 'pointer',
            }}
          >
            Try Again / পুনরায় চেষ্টা করুন
          </button>
        </div>
      </body>
    </html>
  );
}
