import { ImageResponse } from 'next/og';

export const alt =
  'onlinekhataapp — 1 Month Free Bilingual Daily Hisab & Shop Management System';
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '60px 68px',
          background:
            'linear-gradient(135deg, #073833 0%, #0f6960 52%, #134e4a 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Top Row: Brand & Offer Pill */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '18px',
                background: 'rgba(255,255,255,0.14)',
                border: '2px solid #ffce44',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '30px',
                fontWeight: 800,
                color: '#ffce44',
              }}
            >
              HP
            </div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '32px', fontWeight: 800, letterSpacing: '-0.02em' }}>
                onlinekhataapp
              </span>
              <span
                style={{
                  fontSize: '15px',
                  fontWeight: 700,
                  letterSpacing: '0.16em',
                  color: '#ffce44',
                  textTransform: 'uppercase',
                }}
              >
                Trusted Shop SaaS · Pakistan
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              padding: '12px 24px',
              borderRadius: '999px',
              background: '#ffce44',
              color: '#0f1f1d',
              fontSize: '20px',
              fontWeight: 800,
            }}
          >
            1ST MONTH FREE — Rs. 0
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '980px' }}>
          <div
            style={{
              fontSize: '58px',
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: '-0.03em',
            }}
          >
            Bilingual Daily Hisab &amp; Smart Shop Management
          </div>
          <div
            style={{
              fontSize: '26px',
              color: 'rgba(255,255,255,0.88)',
              lineHeight: 1.35,
            }}
          >
            Sales, Live Stock, Expenses &amp; Exact Profit in English &amp; Urdu.
            Then just Rs. 1,500/month.
          </div>
        </div>

        {/* Bottom Feature Badges */}
        <div style={{ display: 'flex', gap: '18px', alignItems: 'center' }}>
          {[
            'EN + Urdu (RTL)',
            'Live Stock Alerts',
            'Auto Profit Calc',
            'Thermal Print Ready',
            '100% Isolated Data',
          ].map((label) => (
            <div
              key={label}
              style={{
                display: 'flex',
                padding: '12px 20px',
                borderRadius: '14px',
                background: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.28)',
                fontSize: '18px',
                fontWeight: 700,
              }}
            >
              {label}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
