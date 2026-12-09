import type { MetadataRoute } from 'next'

/** Lets students add Exam Arena to their phone's home screen with the Failure Academy icon. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Exam Arena | Failure Academy',
    short_name: 'Exam Arena',
    description: 'Timed MCQ practice exams for BUP and Varsity admission, SSC and HSC.',
    start_url: '/portal',
    display: 'standalone',
    background_color: '#0d1324',
    theme_color: '#0d1324',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
