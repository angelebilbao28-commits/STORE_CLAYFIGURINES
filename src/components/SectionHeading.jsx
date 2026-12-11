export default function SectionHeading({ kicker, title, copy }) {
  return (
    <div className="section-heading">
      <span className="eyebrow">{kicker}</span>
      <h2>{title}</h2>
      <p>{copy}</p>
    </div>
  );
}
