import type { Metadata } from 'next'
import Link from 'next/link'
import Container from '@/components/layout/Container'
import { buildMetadata } from '@/lib/seo'

const THESIS_URL = 'https://ux-ai-thesis-doropoulou.vercel.app/'
const GITHUB_URL = 'https://github.com/VassoD'

export const metadata: Metadata = buildMetadata({
  title: 'About',
  description: 'Vasiliki Doropoulou. Product engineer and technical co-founder in Paris. What I write about, and what I like to design and build.',
  path: '/about',
})

export default function AboutPage() {
  return (
    <div className="py-16">
      <Container>
        <article>
          <header className="mb-12">
            <h1 className="font-serif text-4xl font-semibold tracking-tight text-[var(--color-ink)] sm:text-5xl">
              About
            </h1>
          </header>

          <div className="space-y-6 text-[1.0625rem] leading-[1.85] text-[var(--color-ink)]">
            <p>
              I am Vasiliki Doropoulou. Product engineer and technical co-founder, based in Paris.
              I am Greek, which probably explains the references to Greek philosophers.
            </p>

            <p>
              I lead the features squad at{' '}
              <a
                href="https://ublo.immo"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-accent)] underline underline-offset-2 decoration-[var(--color-accent-muted)] hover:decoration-[var(--color-accent)] transition-colors"
              >
                Ublo
              </a>
              , proptech for social housing in France. Frontend, team, and the conditions that make both work.
              I am also building{' '}
              <a
                href="https://inteply.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-accent)] underline underline-offset-2 decoration-[var(--color-accent-muted)] hover:decoration-[var(--color-accent)] transition-colors"
              >
                Inteply
              </a>
              {' '}as technical co-founder: AI infrastructure for newsrooms, AI-assisted and human-directed.
            </p>

            <p>
              I started as a French Literature student in Athens. Wanted to build a game to teach children French.
              Had no idea how. So I taught myself: Python, design, front-end. That chain led to a Master&apos;s
              in Digital Creation at Sorbonne Paris Nord and at 42 Paris.{' '}
              <em>The non-technical background is not a detour. It is why I build differently.</em>
            </p>

            <p>
              <a
                href={THESIS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-accent)] underline underline-offset-2 decoration-[var(--color-accent-muted)] hover:decoration-[var(--color-accent)] transition-colors"
              >
                My thesis
              </a>{' '}
              asked whether AI could read emotion in what people say out loud while they test an interface.
              It could, close to how UX designers read it.{' '}
              <em>Reading emotion is not the same as deciding what to change.</em>
            </p>

            <p>
              I am a woman in engineering and technical leadership. I have imposter syndrome: from the
              non-linear path, from the culture I grew up in, from being one of few women in these rooms.
              Writing is how I push back against that.{' '}
              <em>Thinking out loud is an act of taking up space.</em>
            </p>

            <hr className="border-t border-[var(--color-border)] my-10" />

            <h2 className="font-serif text-2xl font-semibold text-[var(--color-ink)] mt-10 mb-4">
              What I write about
            </h2>

            <ul className="space-y-3 pl-0 list-none">
              {[
                ['Engineering', 'Frontend architecture, developer experience, software that holds up.'],
                ['UX & Product', 'The contract between builder and user. Correct software is not always human software.'],
                ['Philosophy', 'Ideas that changed how I see. Aristotle features heavily. Occasionally Stoicism, occasionally something stranger.'],
                ['Growth', 'What changes and what does not. The longer game.'],
                ['Mental Models', 'Patterns across engineering, organisations, and behaviour.'],
                ['AI', 'Building with LLMs in real products. What AI reveals about creativity and authorship.'],
                ['Notes', 'Less resolved thoughts. Still working them out.'],
              ].map(([title, desc]) => (
                <li key={title} className="grid gap-1 sm:grid-cols-[160px_1fr]">
                  <span className="font-medium text-[var(--color-ink)]">{title}</span>
                  <span className="text-[var(--color-ink-muted)]">{desc}</span>
                </li>
              ))}
            </ul>

            <hr className="border-t border-[var(--color-border)] my-10" />

            <h2 className="font-serif text-2xl font-semibold text-[var(--color-ink)] mt-10 mb-4">
              What I like to design and build
            </h2>

            <p>
              Product interfaces that make complicated work feel clear. I like working across design
              and development, from the first flow to the smallest interaction.
            </p>

            <p>
              AI tools people can question and steer. Creative tools that turn sound, colour, and
              motion into something you can play with.
            </p>

            <p>
              <Link
                href="/portfolio"
                className="text-[var(--color-accent)] underline underline-offset-2 decoration-[var(--color-accent-muted)] hover:decoration-[var(--color-accent)] transition-colors"
              >
                Selected work <span aria-hidden="true">→</span>
              </Link>
            </p>

            <hr className="border-t border-[var(--color-border)] my-10" />

            <p className="text-[var(--color-ink-muted)]">
              You can reach me at{' '}
              <a
                href="https://www.linkedin.com/in/vasilikidoropoulou"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-accent)] underline underline-offset-2 decoration-[var(--color-accent-muted)] hover:decoration-[var(--color-accent)] transition-colors"
              >
                LinkedIn
              </a>
              . I read everything. My code is on{' '}
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-accent)] underline underline-offset-2 decoration-[var(--color-accent-muted)] hover:decoration-[var(--color-accent)] transition-colors"
              >
                GitHub
              </a>
              .
            </p>
          </div>
        </article>
      </Container>
    </div>
  )
}
