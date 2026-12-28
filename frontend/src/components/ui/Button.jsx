import { Link } from 'react-router-dom';
import Spinner from './Spinner';

const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-dark',
  sun: 'bg-sun text-ink hover:bg-[#ffd15f]',
  outline: 'border border-ink/25 bg-white text-ink hover:border-ink',
  danger: 'bg-stop text-white hover:bg-[#a11030]',
  ghost: 'text-ink hover:bg-ink/5',
};

export default function Button({
  to,
  variant = 'primary',
  loading = false,
  icon: Icon,
  className = '',
  children,
  ...props
}) {
  const classes = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-center font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`;
  const content = (
    <>
      {loading ? <Spinner /> : Icon && <Icon aria-hidden className="size-5 shrink-0" />}
      {children}
    </>
  );
  if (to) {
    return (
      <Link to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }
  return (
    <button type="button" className={classes} {...props} disabled={loading || props.disabled}>
      {content}
    </button>
  );
}
