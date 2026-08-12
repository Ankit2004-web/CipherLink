export default function SecurityFeature({ icon, title, description }) {
  return (
    <article className="security-feature">
      <div className="security-feature-icon" aria-hidden="true">
        {icon}
      </div>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </article>
  );
}
