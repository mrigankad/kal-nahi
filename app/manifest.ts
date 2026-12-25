import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kal Nahi', short_name: 'Kal Nahi', lang: 'hi', start_url: '/', display: 'standalone', orientation: 'portrait',
    description: 'Photograph the letter you have been avoiding and get a reply ready to send.',
    background_color: '#6a45f2', theme_color: '#ffffff',
    share_target: { action: '/share', method: 'post', enctype: 'multipart/form-data', params: { title: 'title', text: 'text', url: 'url', files: [{ name: 'letter', accept: ['image/*', 'application/pdf'] }] } },
    icons: [
      { src: '/icons/192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
