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
          border: '24px solid #1C5FA6',
          borderRadius: '84px',
        }}
      >
        <div
          style={{
            display: 'flex',
            fontSize: '230px',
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
            marginTop: '14px',
            padding: '8px 36px',
            background: '#FFF5B8',
            border: '5px solid #B8982E',
            fontSize: '52px',
            fontWeight: 800,
            color: '#111827',
            letterSpacing: '5px',
          }}
        >
          FOCUS
        </div>
      </div>
    ),
    { width: 512, height: 512 }
  );
}
