import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    message: 'Simple test endpoint working',
    timestamp: new Date().toISOString(),
    env: {
      NODE_ENV: process.env.NODE_ENV,
      HOSTNAME: process.env.HOSTNAME || 'unknown'
    }
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    return NextResponse.json({
      message: 'Simple POST test working',
      timestamp: new Date().toISOString(),
      receivedData: body,
      env: {
        NODE_ENV: process.env.NODE_ENV,
        HOSTNAME: process.env.HOSTNAME || 'unknown'
      }
    });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
}