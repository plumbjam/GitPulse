export function GitPulseLogo() {
  return (
    <a className="wordmark" href={import.meta.env.BASE_URL} aria-label="GitPulse home">
      <img src={import.meta.env.BASE_URL + 'gitpulse-icon.png'} alt="" width="34" height="34" />
      Git<span>Pulse</span>
    </a>
  )
}
