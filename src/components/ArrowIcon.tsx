export function ArrowIcon({ direction = 'right' }: { direction?: 'right' | 'down' }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
      className="btn__svg"
    >
      {direction === 'down' ? (
        <path
          d="M7 2.25V11.5M7 11.5L3 7.5M7 11.5L11 7.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="square"
        />
      ) : (
        <path
          d="M2.25 7H11.5M11.5 7L7.5 3M11.5 7L7.5 11"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="square"
        />
      )}
    </svg>
  );
}
