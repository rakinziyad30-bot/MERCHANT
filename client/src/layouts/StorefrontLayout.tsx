import { Outlet } from "react-router-dom";
import { Footer } from "../components/Footer";
import { Navbar } from "../components/Navbar";

export function StorefrontLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F6F2] text-[#171715]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
