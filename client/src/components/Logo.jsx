export default function Logo({ className = '', variant = 'default' }) {
  return (
    <img
      src="/atb-logo.png"
      alt="ATB — البنك العربي لتونس"
      className={`atb-logo atb-logo--${variant} ${className}`.trim()}
    />
  );
}
