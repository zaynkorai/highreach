import { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: 'HighReach CRM',
        short_name: 'HighReach',
        description: 'The Premium Speed to Lead Platform for SMBs.',
        start_url: '/dashboard',
        display: 'standalone',
        background_color: '#F6F4EF',
        theme_color: '#D94826',
        icons: [
            {
                src: '/icon.svg',
                sizes: 'any',
                type: 'image/svg+xml',
            },
            {
                src: '/icon.svg',
                sizes: '192x192',
                type: 'image/svg+xml',
            },
            {
                src: '/icon.svg',
                sizes: '512x512',
                type: 'image/svg+xml',
            },
        ],
    }
}
