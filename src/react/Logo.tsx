// Three honeycomb cells. public/favicon.svg draws the same shape.
export default function Logo() {
  return (
    <svg
      className="size-7 shrink-0 text-accent-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7.67 3.95l3.72 2.15v4.3l-3.72 2.15-3.72-2.15V6.1zM16.33 3.95l3.72 2.15v4.3l-3.72 2.15-3.72-2.15V6.1zM12 11.45l3.72 2.15v4.3L12 20.05 8.28 17.9v-4.3z" />
    </svg>
  );
}
