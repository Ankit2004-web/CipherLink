export default function SecurityFeatureCard({ icon, title, description }) {
  return (
    <article className="cl-reg-feature">
      <span className="cl-reg-feature-ico" aria-hidden="true">
        {icon}
      </span>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </article>
  );
}
