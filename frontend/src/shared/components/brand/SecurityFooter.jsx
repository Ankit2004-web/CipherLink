export default function SecurityFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="security-footer">
      <p className="security-footer-copy">
        © {year} CipherLink. All rights reserved.
      </p>
    </footer>
  );
}
