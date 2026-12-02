import Link from 'next/link';
import SignOut from './SignOut';
export default function AdminTabs({ role, active }: { role: string; active: string }) {
  const tabs = [['/admin', 'Overview'], ['/admin/schedule', 'Schedule'], ['/admin/requests', 'Requests'], ...(role === 'owner' ? [['/admin/revenue', 'Revenue'], ['/admin/settings', 'Settings']] : [])];
  return (
    <>
      <div className="top"><div className="brand">Cricket Adda Admin</div><SignOut /></div>
      <div className="tabs">{tabs.map(([href, label]) => (
        <Link key={href} href={href} className={`chip ${active === href ? 'on' : ''}`}>{label}</Link>
      ))}</div>
    </>
  );
}
