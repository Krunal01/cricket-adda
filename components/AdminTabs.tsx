'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import SignOut from './SignOut';

export default function AdminTabs({ role, active }: { role: string; active: string }) {
  const [loadingTab, setLoadingTab] = useState<string | null>(null);
  const tabs = [
    ['/admin', 'Overview'],
    ['/admin/schedule', 'Schedule'],
    ['/admin/requests', 'Requests'],
    ...(role === 'owner' ? [['/admin/revenue', 'Revenue'], ['/admin/settings', 'Settings']] : []),
  ];

  useEffect(() => {
    setLoadingTab(null);
  }, [active]);

  return (
    <>
      <div className="top"><div className="brand">Cricket Adda Admin</div><SignOut /></div>
      <div className="tabs">
        {tabs.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            onClick={() => { if (href !== active) setLoadingTab(href); }}
            className={`chip ${active === href ? 'on' : ''}`}
          >
            {loadingTab === href ? <><span className="spin" />{label}</> : label}
          </Link>
        ))}
      </div>
    </>
  );
}
