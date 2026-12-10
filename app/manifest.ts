import type { MetadataRoute } from 'next'

/** Installable app: black × crimson, opens straight to the student's portal (login if signed out). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'Failure Academy Exam Arena',
    short_name: 'Exam Arena',
    description: 'Timed MCQ practice exams for BUP and Varsity admission, SSC and HSC.',
    start_url: '/portal?source=pwa',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#090909',
    theme_color: '#090909',
    categories: ['education'],
    lang: 'en',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
