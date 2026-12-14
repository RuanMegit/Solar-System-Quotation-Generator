import { useState } from "react";
import Header from "./components/header/Header";
import type { PageKey } from "./components/header/Header";
import Calculate from "./pages/calculate/Calculate";
import Contact from "./pages/contact/Contact";
import Footer from "./components/footer/Footer";
import "./App.css";

function App() {
  const [activePage, setActivePage] = useState<PageKey>("home");

  const handleNavigate = (page: PageKey) => {
    setActivePage(page);
  };

  return (
    <div
      className="app-container"
      style={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
      }}
    >
      <Header activePage={activePage} onNavigate={handleNavigate} />

      <main
        style={{
          padding: "40px 20px",
          maxWidth: "1200px",
          margin: "0 auto",
          flex: 1,
          width: "100%",
        }}
      >
        {activePage === "home" && <Calculate />}

        {activePage === "contact" && <Contact />}
      </main>

      <Footer />
    </div>
  );
}

export default App;
