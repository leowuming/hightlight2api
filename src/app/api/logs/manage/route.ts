import { NextRequest, NextResponse } from 'next/server';
import { logManager } from '@/lib/log-manager';
import { createLogger } from '@/lib/logger';

const logger = createLogger('LogsManageAPI');

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    
    logger.info('Logs management request received', { action });
    
    switch (action) {
      case 'stats':
        const stats = logManager.getLogStats();
        return NextResponse.json({
          success: true,
          data: {
            ...stats,
            totalSizeMB: (stats.totalSize / (1024 * 1024)).toFixed(2),
            config: {
              retentionDays: 7,
              maxFileSizeMB: 10,
              hasAutoCleanup: true,
              hasArchive: true
            }
          }
        });
        
      case 'files':
        const files = logManager.getAllLogFiles();
        return NextResponse.json({
          success: true,
          data: files.map(file => ({
            name: file.name,
            size: file.size,
            sizeMB: (file.size / (1024 * 1024)).toFixed(2),
            createdAt: file.createdAt.toISOString(),
            modifiedAt: file.modifiedAt.toISOString(),
            isArchive: file.isArchive
          }))
        });
        
      default:
        return NextResponse.json(
          { error: "Invalid action parameter" },
          { status: 400 }
        );
    }
    
  } catch (error) {
    logger.error('Logs management API error', { 
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');
    
    logger.info('Logs management action requested', { action });
    
    switch (action) {
      case 'cleanup':
        const cleanupResult = await logManager.triggerCleanup();
        return NextResponse.json({
          success: true,
          message: `成功删除 ${cleanupResult.deletedFiles} 个文件，释放 ${cleanupResult.freedSpace} 字节`,
          data: cleanupResult
        });
        
      case 'rotate':
        const rotationResult = await logManager.triggerRotation();
        return NextResponse.json({
          success: true,
          message: `成功轮换 ${rotationResult.rotatedFiles} 个文件`,
          data: rotationResult
        });
        
      default:
        return NextResponse.json(
          { error: "Invalid action parameter" },
          { status: 400 }
        );
    }
    
  } catch (error) {
    logger.error('Logs management action error', { 
      error: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined
    });
    
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 }
    );
  }
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400",
    },
  });
}