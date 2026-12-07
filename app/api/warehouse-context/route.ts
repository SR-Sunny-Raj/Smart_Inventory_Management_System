import { NextResponse } from 'next/server';
import { z } from 'zod';
import { auth } from '@/auth';
import { SELECTED_WAREHOUSE_COOKIE } from '@/features/warehouses/lib/warehouse-context';
import { prisma } from '@/lib/prisma';

const warehouseSelectionSchema = z.object({
  warehouseId: z.string().uuid(),
});

export async function POST(request: Request) {
  const session = await auth();

  if (!session?.user) {
    return NextResponse.json(
      {
        success: false,
        message: 'You must be signed in to select a warehouse.',
      },
      { status: 401 },
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: 'Request body must be valid JSON.',
      },
      { status: 400 },
    );
  }

  const parsedBody = warehouseSelectionSchema.safeParse(body);

  if (!parsedBody.success) {
    return NextResponse.json(
      {
        success: false,
        message: 'Select a valid warehouse.',
      },
      { status: 400 },
    );
  }

  try {
    const warehouse = await prisma.warehouse.findFirst({
      where: {
        id: parsedBody.data.warehouseId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        code: true,
      },
    });

    if (!warehouse) {
      return NextResponse.json(
        {
          success: false,
          message: 'The selected warehouse does not exist or is inactive.',
        },
        { status: 404 },
      );
    }

    const response = NextResponse.json({
      success: true,
      message: `${warehouse.name} is now the active warehouse.`,
      warehouse,
    });

    response.cookies.set({
      name: SELECTED_WAREHOUSE_COOKIE,
      value: warehouse.id,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      priority: 'medium',
    });

    return response;
  } catch (error) {
    console.error('Warehouse selection failed:', error);

    return NextResponse.json(
      {
        success: false,
        message: 'We could not change the active warehouse. Please try again.',
      },
      { status: 500 },
    );
  }
}
