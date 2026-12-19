import "./Header.css";

export type PageKey = "home" | "contact" | "login" | "register" | "dashboard";

interface HeaderProps {
  activePage: PageKey;
  onNavigate: (page: PageKey) => void;
  isLoggedIn?: boolean;
}

function Header({ activePage, onNavigate, isLoggedIn = false }: HeaderProps) {
  const handleSelect = (
    event: React.MouseEvent<HTMLAnchorElement>,
    page: PageKey,
  ) => {
    event.preventDefault();
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <a
          href="#home"
          className="brand-title"
          onClick={(e) => handleSelect(e, "home")}
        >
          Solar System Calculator
        </a>

        <nav className="site-nav" aria-label="Primary navigation">
          <ul className="nav-list">
            <li>
              <a
                href="#home"
                className={`nav-link ${activePage === "home" ? "is-active" : ""}`}
                onClick={(e) => handleSelect(e, "home")}
              >
                Home
              </a>
            </li>

            <li>
              <a
                href="#contact"
                className={`nav-link ${activePage === "contact" ? "is-active" : ""}`}
                onClick={(e) => handleSelect(e, "contact")}
              >
                Contact
              </a>
            </li>

            {isLoggedIn ? (
              <li>
                <a
                  href="#dashboard"
                  className={`nav-link ${activePage === "dashboard" ? "is-active" : ""}`}
                  onClick={(e) => handleSelect(e, "dashboard")}
                >
                  Dashboard
                </a>
              </li>
            ) : (
              <>
                <li>
                  <a
                    href="#login"
                    className={`nav-link ${activePage === "login" ? "is-active" : ""}`}
                    onClick={(e) => handleSelect(e, "login")}
                  >
                    Login
                  </a>
                </li>

                <li>
                  <a
                    href="#register"
                    className={`nav-link ${activePage === "register" ? "is-active" : ""}`}
                    onClick={(e) => handleSelect(e, "register")}
                  >
                    Register
                  </a>
                </li>
              </>
            )}
          </ul>
        </nav>
      </div>
    </header>
  );
}

export default Header;
