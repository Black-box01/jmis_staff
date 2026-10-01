import "bootstrap/dist/css/bootstrap.min.css";
import "react-toastify/dist/ReactToastify.css";
import "../src/styles/StaffShell.css";

export const metadata = {
  title: "JMIS Staff Portal",
  description: "Staff portal for Jeshurun Montessori International School",
  icons: { icon: "/favicon.ico?v=2" },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
