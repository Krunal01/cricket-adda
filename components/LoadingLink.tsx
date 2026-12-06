'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function LoadingLink({
  href,
  className,
  style,
  children,
}: {
  href: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const [loading, setLoading] = useState(false);

  return (
    <Link
      href={href}
      className={className}
      style={style}
      onClick={() => setLoading(true)}
    >
      {loading ? <><span className="spin" />{children}</> : children}
    </Link>
  );
}
