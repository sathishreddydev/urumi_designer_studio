// Force the login page to always render in light mode regardless of the
// user's previously saved theme. The login UI is designed for light mode only.
export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="light" data-theme="light">
      {children}
    </div>
  );
}
