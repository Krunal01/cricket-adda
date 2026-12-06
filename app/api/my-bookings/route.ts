import { NextResponse } from 'next/server';
import { db } from '@/lib/supabase';
import { todayIST } from '@/lib/time';

export const dynamic = 'force-dynamic';

// GET /api/my-bookings?phone=9876543210
export async function GET(req: Request) {
  try {
    const u = new URL(req.url);
    const phone = (u.searchParams.get('phone') || '').replace(/\D/g, '').slice(-10);
    if (phone.length !== 10) {
      return NextResponse.json({ error: 'Enter a valid 10-digit phone number.' }, { status: 400 });
    }

    const sb = db();
    const { data: customer } = await sb
      .from('customers')
      .select('id,name')
      .eq('phone', phone)
      .maybeSingle();

    if (!customer) {
      return NextResponse.json({ bookings: [] });
    }

    const { data: bookings, error } = await sb
      .from('bookings')
      .select('id,business_date,start_at,duration_hours,amount,status,code,sports(name)')
      .eq('customer_id', customer.id)
      .gte('business_date', todayIST())
      .in('status', ['confirmed', 'used', 'held', 'cancelled', 'refunded'])
      .order('start_at', { ascending: true })
      .limit(20);

    if (error) {
      return NextResponse.json({ error: 'Could not load bookings.' }, { status: 500 });
    }

    return NextResponse.json({ customer: customer.name, bookings: bookings || [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
