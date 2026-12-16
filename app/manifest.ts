import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'FOCUS — SOP Execution & Proof Vault',
    short_name: 'FOCUS',
    description: 'SAP GUI style SOP Focus Studio, Blueprint Builder & Proof Vault',
    start_url: '/',
    display: 'standalone',
    background_color: '#E4EEF7',
    theme_color: '#B4CCE3',
    orientation: 'any',
    icons: [
      {
        src: '/icon-192',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}