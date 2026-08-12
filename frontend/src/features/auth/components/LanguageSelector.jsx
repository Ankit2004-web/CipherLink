/**
 * Displays active language only.
 * Full i18n is not implemented in this project, so we do not fake language switching.
 */
export default function LanguageSelector() {
  return (
    <div className="header-chip static" aria-label="Language: English">
      <span aria-hidden="true">🌐</span>
      English
    </div>
  );
}
