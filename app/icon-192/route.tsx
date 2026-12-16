import { ImageResponse } from 'next/og';

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(180deg, #E3EEF8 0%, #9BC0E6 100%)',
          border: '10px solid #1C5FA6',
          borderRadius: '32px',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: '88px',
            fontWeight: 900,
            color: '#0B2E52',
            lineHeight: 1,
          }}
        >
          F
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: '6px',
            padding: '3px 14px',
            background: '#FFF5B8',
            border: '2px solid #B8982E',
            fontSize: '20px',
            fontWeight: 800,
            color: '#111827',
            letterSpacing: '2px',
          }}
        >
          FOCUS
        </div>
      </div>
    ),
    { width: 192, height: 192 }
  );
}