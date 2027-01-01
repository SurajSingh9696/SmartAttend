import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { connectDB } from '@/lib/db';
import User from '@/models/User';

export async function GET() {
  try {
    const session = await auth();
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const college = await User.findById(session.user.id)
      .select('name email collegeProfile createdAt')
      .lean();

    return NextResponse.json({ college }, { status: 200 });
  } catch (error) {
    console.error('[admin-college-profile] Error fetching college profile:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const session = await auth();
    if (!session || session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();
    const body = await req.json();
    const user = await User.findById(session.user.id);
    if (!user) {
      return NextResponse.json({ error: 'Institution account not found' }, { status: 404 });
    }

    if (typeof body.name === 'string' && body.name.trim()) {
      user.name = body.name.trim();
    }
    if (!user.collegeProfile) {
      user.collegeProfile = {
        code: '',
        contactEmail: user.email,
        contactPhone: '',
        area: '',
        programs: [],
      };
    }
    if (typeof body.code === 'string') user.collegeProfile.code = body.code.trim();
    if (typeof body.contactPhone === 'string') user.collegeProfile.contactPhone = body.contactPhone.trim();
    if (typeof body.area === 'string') user.collegeProfile.area = body.area.trim();
    if (typeof body.contactEmail === 'string' && body.contactEmail.trim()) {
      user.collegeProfile.contactEmail = body.contactEmail.trim().toLowerCase();
    }

    user.markModified('collegeProfile');
    await user.save();

    return NextResponse.json({
      success: true,
      college: {
        name: user.name,
        email: user.email,
        collegeProfile: user.collegeProfile,
      },
    });
  } catch (error) {
    console.error('[admin-college-profile] Error updating college profile:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
