import { profile } from "../data/profile"

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <span>
          © {new Date().getFullYear()} {profile.displayName}
        </span>
        <div className="links">
          <a
            className="link"
            href={profile.siteSource}
            target="_blank"
            rel="noopener noreferrer"
          >
            Site source
          </a>
          <a className="link" href="#top">
            Back to top
          </a>
        </div>
      </div>
    </footer>
  )
}
