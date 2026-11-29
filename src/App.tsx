import { useState } from "react";
import Header from "./components/header/Header";
import type { PageKey } from "./components/header/Header";
import Calculate from "./pages/calculate/Calculate";
import Contact from "./pages/contact/Contact";
import Footer from "./components/footer/Footer"; // <-- Added Footer import
import "./App.css";

function App() {
  const [activePage, setActivePage] = useState<PageKey>("home");
  const [showCalculator, setShowCalculator] = useState(false);

  const handleNavigate = (page: PageKey) => {
    setActivePage(page);
    setShowCalculator(false);
  };

  return (
    // Using flexbox on the main container helps push the footer to the bottom
    <div
      className="app-container"
      style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}
    >
      <Header activePage={activePage} onNavigate={handleNavigate} />

      {/* flex: 1 makes the main content stretch to fill available space, pushing the footer down */}
      <main
        style={{
          padding: "40px 20px",
          maxWidth: "1200px",
          margin: "0 auto",
          flex: 1,
          width: "100%",
        }}
      >
        {activePage === "home" && (
          <div>
            <h1>Home Page</h1>
            <p>Welcome to the Solar System Calculator app.</p>
          </div>
        )}

        {activePage === "about" && (
          <div>
            <h1>About Us</h1>
            <p>Learn more about this project.</p>
          </div>
        )}

        {activePage === "services" && (
          <div>
            <h1>Our Services</h1>

            {!showCalculator && (
              <button
                onClick={() => setShowCalculator(true)}
                style={{
                  padding: "12px 24px",
                  fontSize: "16px",
                  backgroundColor: "#007bff",
                  color: "white",
                  border: "none",
                  borderRadius: "5px",
                  cursor: "pointer",
                  marginTop: "20px",
                }}
              >
                Open Solar System Calculator
              </button>
            )}

            {showCalculator && (
              <div style={{ marginTop: "20px" }}>
                <button
                  onClick={() => setShowCalculator(false)}
                  style={{
                    marginBottom: "20px",
                    padding: "8px 16px",
                    cursor: "pointer",
                  }}
                >
                  ← Back to Services
                </button>

                <Calculate />
              </div>
            )}
          </div>
        )}

        {activePage === "contact" && <Contact />}
      </main>

      <Footer />
    </div>
  );
}

export default App;
