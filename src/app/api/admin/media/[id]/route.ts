import { NextRequest, NextResponse } from 'next/server';
import { hasPermission } from '@/lib/rbac';
import connectToDatabase from '@/lib/mongodb';
import Media from '@/models/Media';
import { updateMediaMeta } from '@/lib/mediaUpdate';
import { unlink } from 'fs/promises';
import path from 'path';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await hasPermission(req, 'media', 'update'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }
  try {
    const { id } = await params;
    await connectToDatabase();
    const body = await req.json();
    return await updateMediaMeta(req, body, id);
  } catch (error: any) {
    console.error('Media update error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await hasPermission(req, 'media', 'delete'))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }
  try {
    const { id } = await params;
    await connectToDatabase();
    
    // Find media record to get the URL
    const media = await Media.findById(id);
    if (!media) {
      return NextResponse.json({ error: 'Media not found' }, { status: 404 });
    }

    // Attempt to delete physical file
    try {
      const filename = media.url.split('/').pop();
      if (filename) {
        const filePath = path.join(process.cwd(), 'public', 'uploads', filename);
        await unlink(filePath);
      }
    } catch (err) {
      console.warn('Physical file deletion failed or file already gone:', err);
      // We continue anyway to clean up the DB record
    }

    await Media.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Media delete error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
