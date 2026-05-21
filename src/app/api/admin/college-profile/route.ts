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
