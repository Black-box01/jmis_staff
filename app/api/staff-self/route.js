import { NextResponse } from 'next/server';
import { requireStaffCaller, serviceClient } from '@/src/utils/serverAuth.js';

// PATCH /api/staff-self — self-service change of the signed-in staff member's
// LOGIN email (body: { newEmail }). Staff start on a provisional admin-created
// email and replace it with their personal one from the Profile page. Runs on
// the service-role key server-side; the caller must be an active staff profile
// linked to their auth user, and only their own account is ever touched.
// Signing in with the full name keeps working regardless (resolved via
// jmis_staff), so a mistyped email is never a lock-out.
export async function PATCH(request) {
  try {
    const caller = await requireStaffCaller(request);
    if (!caller) {
      return NextResponse.json({ error: 'Sign-in required' }, { status: 401 });
    }

    const { newEmail } = await request.json().catch(() => ({}));
    const email = String(newEmail || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 });
    }

    const admin = serviceClient();

    // The caller's own staff profile (linked by auth user id, or the legacy
    // email match for records created outside this flow).
    const { data: staff, error: findErr } = await admin
      .from('jmis_staff')
      .select('id, email, status')
      .or(`auth_user_id.eq.${caller.id},email.eq.${caller.email}`)
      .limit(1)
      .maybeSingle();
    if (findErr || !staff) {
      return NextResponse.json({ error: 'No staff record is linked to this login' }, { status: 403 });
    }
    if (staff.status && staff.status !== 'active') {
      return NextResponse.json({ error: 'Your account is not active — contact the administrator' }, { status: 403 });
    }
    if ((staff.email || '').toLowerCase() === email) {
      return NextResponse.json({ ok: true, email, unchanged: true });
    }

    // Reject emails already used by another staff profile
    const { data: clash } = await admin
      .from('jmis_staff')
      .select('id')
      .ilike('email', email)
      .neq('id', staff.id)
      .maybeSingle();
    if (clash) {
      return NextResponse.json({ error: 'That email is already used by another staff account' }, { status: 409 });
    }

    const { error: authErr } = await admin.auth.admin.updateUserById(caller.id, { email });
    if (authErr) {
      const taken = /already/i.test(authErr.message || '');
      return NextResponse.json(
        { error: taken ? 'That email is already registered — use a different one' : `Could not update email: ${authErr.message}` },
        { status: taken ? 409 : 500 }
      );
    }

    // Keep the profile + teacher-access list in sync with the new login email
    await admin.from('jmis_staff').update({ email }).eq('id', staff.id);
    try {
      await admin.from('jmis_teacherauth').update({ email }).eq('email', (staff.email || '').toLowerCase());
    } catch { /* non-fatal */ }

    return NextResponse.json({ ok: true, email });
  } catch (error) {
    console.error('staff-self PATCH error:', error);
    const msg = String(error?.message || '').includes('SERVICE_ROLE')
      ? 'Server is missing SUPABASE_SERVICE_ROLE_KEY'
      : error.message || 'Request failed';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
