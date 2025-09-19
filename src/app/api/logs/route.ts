import { NextRequest, NextResponse } from 'next/server';
import { createLogger } from '@/lib/logger';
import { logManager } from '@/lib/log-manager';
import fs from 'fs';
import path from 'path';

const logger = createLogger('LogsAPI');

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get('date');
    const lines = parseInt(searchParams.get('lines') || '100');
    const level = searchParams.get('level'); // 新增日志级别参数
    const includeArchive = searchParams.get('includeArchive') === 'true';
    
    logger.info('Logs request received', { date, lines, level, includeArchive });
    
    if (!date) {
      logger.warn('Missing date parameter in logs request');
      return NextResponse.json(
        { error: "Missing date parameter" },
        { status: 400 }
      );
    }
    
    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
      logger.warn('Invalid date format in logs request', { date });
      return NextResponse.json(
        { error: "Invalid date format. Use YYYY-MM-DD" },
        { status: 400 }
      );
    }
    
    // 首先尝试获取主日志文件
    let logFile = logManager.getLogFileByDate(date);
    
    // 如果主文件不存在且包含归档，尝试查找归档文件
    if (!logFile && includeArchive) {
      const allFiles = logManager.getAllLogFiles();
      const archiveFile = allFiles.find(file => 
        file.isArchive && file.name.includes(date) && file.name.endsWith('.log')
      );
      
      if (archiveFile) {
        logFile = archiveFile;
      }
    }
    
    // Check if log file exists
    if (!logFile) {
      logger.warn('Log file not found', { date, includeArchive });
      return NextResponse.json(
        { error: "Log file not found for the specified date" + (includeArchive ? ' (including archives)' : '') },
        { status: 404 }
      );
    }
    
    // Read log file
    const logContent = fs.readFileSync(logFile.path, 'utf8');
    
    // Split into lines and get the last N lines
    const logLines = logContent.split('\n').filter(line => line.trim());
    
    // Apply level filter if specified
    let filteredLines = logLines;
    if (level && level !== 'ALL') {
      filteredLines = logLines.filter(line => {
        const regex = /^\[([^\]]+)\] \[([^\]]+)\] \[([^\]]+)\] (.+)$/;
        const match = line.match(regex);
        return match && match[2] === level;
      });
    }
    
    // Sort by timestamp (descending - newest first)
    filteredLines.sort((a, b) => {
      const regex = /^\[([^\]]+)\]/;
      const matchA = a.match(regex);
      const matchB = b.match(regex);
      
      if (!matchA || !matchB) return 0;
      
      const timestampA = matchA[1];
      const timestampB = matchB[1];
      
      // Parse timestamps for comparison (format: YYYY-MM-DD HH:mm:ss.SSS)
      return timestampB.localeCompare(timestampA);
    });
    
    // Get the last N lines from filtered results (now sorted by timestamp)
    const lastLines = filteredLines.slice(-lines);
    
    logger.info('Logs retrieved successfully', { 
      date, 
      level,
      includeArchive,
      isArchive: logFile.isArchive,
      totalLines: logLines.length,
      filteredLines: filteredLines.length,
      returnedLines: lastLines.length 
    });
    
    return NextResponse.json({
      date: date,
      isArchive: logFile.isArchive,
      totalLines: logLines.length,
      lines: lastLines
    });
    
  } catch (error) {
    logger.error('Logs API error', { 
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
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "86400",
    },
  });
}