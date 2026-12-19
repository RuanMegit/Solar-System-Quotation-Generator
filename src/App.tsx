import { useEffect, useState } from "react";
import { api } from "./api";
import Header from "./components/header/Header";
import type { PageKey } from "./components/header/Header";
import Contact from "./pages/contact/Contact";
import Register from "./pages/register/Register";
import Login from "./pages/login/Login";
import type { Company } from "./pages/login/Login";
import Dashboard from "./pages/dashboard/Dashboard";
import Footer from "./components/footer/Footer";
import "./App.css";

function App() {
  const [activePage, setActivePage] = useState<PageKey>("home");
  const [company, setCompany] = useState<Company | null>(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  // On page load, ask the backend whether the login cookie is still valid so a
  // refresh doesn't log the company out.
  useEffect(() => {
    api<{ company: Company }>("/auth/me")
      .then((data) => {
        setCompany(data.company);
        setActivePage("dashboard");
      })
      .catch(() => {
        // Not logged in - stay on the home page.
      })
      .finally(() => setIsCheckingSession(false));
  }, []);

  const handleNavigate = (page: PageKey) => {
    setActivePage(page);
  };

  const handleLogin = (loggedInCompany: Company) => {
    setCompany(loggedInCompany);
    setActivePage("dashboard");
  };

  const handleLogout = async () => {
    try {
      // Tells the backend to clear the httpOnly cookie.
      await api("/auth/logout", { method: "POST" });
    } catch {
      // Even if this fails, drop the local session.
    }

    setCompany(null);
    setActivePage("home");
  };

  if (isCheckingSession) {
    return (
      <div className="app-container">
        <main className="app-main">
          <p>Loading...</p>
        </main>
      </div>
    );
  }

  return (
    <div className="app-container">
      <Header
        activePage={activePage}
        onNavigate={handleNavigate}
        isLoggedIn={company !== null}
      />

      <main className="app-main">
        {activePage === "home" && (
          <section className="home-introduction">
            <div className="introduction-heading">
              <h1>Welcome to Solar Calculator SA</h1>

              <p>
                A simple platform designed to help solar installation companies
                calculate solar systems and generate professional quotations.
              </p>
            </div>

            <div className="workflow">
              <h2>How it works</h2>

              <ol className="workflow-list">
                <li>
                  <strong>Register your company</strong>
                  <p>Create an account and enter your company details.</p>
                </li>

                <li>
                  <strong>Log in to your dashboard</strong>
                  <p>Access your company's workspace.</p>
                </li>

                <li>
                  <strong>Enter client requirements</strong>
                  <p>
                    Add electricity usage, appliances and backup requirements.
                  </p>
                </li>

                <li>
                  <strong>Calculate a solar system</strong>
                  <p>
                    Estimate the required solar components and system costs.
                  </p>
                </li>

                <li>
                  <strong>Generate a quotation</strong>
                  <p>
                    Create a professional PDF quotation using your company
                    details.
                  </p>
                </li>

                <li>
                  <strong>Save your quotations</strong>
                  <p>
                    Access and download your saved quotations whenever needed.
                  </p>
                </li>
              </ol>
            </div>

            <div className="introduction-actions">
              <button
                className="home-button"
                onClick={() => setActivePage("register")}
              >
                Register your company
              </button>

              <button
                className="home-login-button"
                onClick={() => setActivePage("login")}
              >
                Already registered? Log in
              </button>
            </div>
          </section>
        )}

        {activePage === "contact" && <Contact />}

        {activePage === "register" && <Register />}

        {activePage === "login" && <Login onLogin={handleLogin} />}

        {activePage === "dashboard" && company && (
          <Dashboard company={company} onLogout={() => void handleLogout()} />
        )}
      </main>

      <Footer />
    </div>
  );
}

export default App;
