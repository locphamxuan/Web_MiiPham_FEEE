'use client';

// Last-resort boundary when the root layout itself fails (no providers available here).
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="vi">
      <body style={{ fontFamily: 'system-ui, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0, background: '#fffafc', color: '#2b1d24' }}>
        <div style={{ textAlign: 'center', padding: 24 }}>
          <h1 style={{ fontSize: 24 }}>Rất tiếc, đã có lỗi xảy ra</h1>
          <p style={{ color: '#7a6a72' }}>Vui lòng thử lại sau ít phút.</p>
          <button onClick={reset} style={{ marginTop: 16, padding: '10px 20px', borderRadius: 999, border: 0, background: '#d6275f', color: '#fff', cursor: 'pointer' }}>
            Thử lại
          </button>
        </div>
      </body>
    </html>
  );
}
