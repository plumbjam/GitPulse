import { Github, ArrowUpRight } from 'lucide-react'
import { GitPulseLogo } from '@/components/brand/GitPulseLogo'

export function Header() {
  return (
    <header className="site-header">
      <GitPulseLogo />
      <a href="https://github.com/plumbjam/GitPulse" className="source-link">
        <Github size={17} aria-hidden />
        <span>Source</span>
        <ArrowUpRight size={13} aria-hidden />
      </a>
    </header>
  )
}
