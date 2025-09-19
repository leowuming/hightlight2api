import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import { join } from 'path';

export async function GET(request: NextRequest) {
  try {
    const staticPath = join(process.cwd(), '.next', 'static');
    const chunksPath = join(staticPath, 'chunks');
    
    // 检查关键文件是否存在
    const filesToCheck = [
      'chunks/main-app.js',
      'chunks/app-pages-internals.js',
      'chunks/app/page.js',
      'css/app/layout.css'
    ];
    
    const fileStatus = {};
    
    for (const file of filesToCheck) {
      try {
        const filePath = join(staticPath, file);
        const stats = await fs.stat(filePath);
        fileStatus[file] = {
          exists: true,
          size: stats.size,
          path: filePath
        };
      } catch (error) {
        fileStatus[file] = {
          exists: false,
          error: (error as Error).message
        };
      }
    }
    
    return NextResponse.json({
      success: true,
      staticPath,
      chunksPath,
      files: fileStatus,
      timestamp: new Date().toISOString(),
    });
    
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: (error as Error).message,
    }, { status: 500 });
  }
}
