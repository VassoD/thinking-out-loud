/** @type {import('next').NextConfig} */
const nextConfig = {
  pageExtensions: ['ts', 'tsx', 'mdx'],
  // Next 15 keeps next-mdx-remote external, so it would build MDX elements with the installed React 18,
  // which the bundled React 19 renderer rejects. Bundling it makes it use the same React as the app.
  transpilePackages: ['next-mdx-remote'],
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  async redirects() {
    return [
      {
        source: '/portfolio/pitch-roast',
        destination: '/portfolio/pitchmate',
        permanent: true,
      },
      {
        source: '/portfolio/common-form',
        destination: '/portfolio/resonance',
        permanent: true,
      },
      {
        source: '/portfolio/codex-team-brief',
        destination: '/portfolio/teamroom',
        permanent: true,
      },
    ]
  },
  async headers() {
    return [
      {
        source: '/rss.xml',
        headers: [{ key: 'Content-Type', value: 'application/rss+xml; charset=utf-8' }],
      },
    ]
  },
}

export default nextConfig
