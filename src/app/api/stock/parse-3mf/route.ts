import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 30;

interface ParsedFilament {
  amsSlot: number | null;
  weightGrams: number;
  type: string;
  color: string;
  usedLengthM: number;
}

interface Parsed3MF {
  fileName: string;
  printTimeSeconds: number;
  printTimeHours: number;
  filaments: ParsedFilament[];
  totalWeightGrams: number;
}

/**
 * Parse a .3MF file (ZIP archive) and extract print info from Bambu Studio slice data.
 * 
 * .3MF files from Bambu Studio contain:
 * - Metadata/slice_info.config: XML with estimated_print_time and filament info
 * - OR other XML files with slice metadata
 * 
 * The file is NEVER stored - it's parsed in memory and immediately discarded.
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 });
    }

    // Validate file extension
    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.3mf')) {
      return NextResponse.json({ error: 'Le fichier doit être un fichier .3MF' }, { status: 400 });
    }

    // Limit file size to 50MB
    if (file.size > 50 * 1024 * 1024) {
      return NextResponse.json({ error: 'Fichier trop volumineux (max 50MB)' }, { status: 400 });
    }

    // Read file as ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Parse the ZIP archive
    const JSZip = await import('jszip');
    const zip = await JSZip.default.loadAsync(buffer);

    // Try to find slice info in various locations Bambu Studio uses
    const sliceInfoPath = findSliceInfoFile(zip);
    
    if (!sliceInfoPath) {
      return NextResponse.json({ 
        error: 'Aucune donnée de découpage trouvée. Assurez-vous que le fichier a été découpé (sliced) dans Bambu Studio avant l\'export.' 
      }, { status: 400 });
    }

    const sliceInfoContent = await zip.file(sliceInfoPath)!.async('string');
    const parsed = parseSliceInfo(sliceInfoContent, file.name);

    return NextResponse.json(parsed);
  } catch (error) {
    console.error('Error parsing .3MF file:', error);
    return NextResponse.json({ 
      error: 'Erreur lors de l\'analyse du fichier .3MF. Vérifiez que c\'est un fichier valide.' 
    }, { status: 400 });
  }
}

function findSliceInfoFile(zip: import('jszip')): string | null {
  // Bambu Studio stores slice info in various possible locations
  const possiblePaths = [
    'Metadata/slice_info.config',
    'Metadata/slice_info.config.gcode',
    'Metadata/model_settings.config',
    'Metadata/project_settings.config',
  ];

  for (const path of possiblePaths) {
    if (zip.file(path)) {
      return path;
    }
  }

  // Search for any XML/config file in Metadata that might contain slice info
  const metadataFiles: string[] = [];
  zip.forEach((relativePath) => {
    if (relativePath.startsWith('Metadata/') && 
        (relativePath.endsWith('.config') || relativePath.endsWith('.xml'))) {
      metadataFiles.push(relativePath);
    }
  });

  // Look for files that might contain print time
  for (const path of metadataFiles) {
    if (path.toLowerCase().includes('slice') || path.toLowerCase().includes('print')) {
      return path;
    }
  }

  // If we have any metadata config files, try the first one
  if (metadataFiles.length > 0) {
    return metadataFiles[0];
  }

  return null;
}

function parseSliceInfo(content: string, fileName: string): Parsed3MF {
  const filaments: ParsedFilament[] = [];
  let printTimeSeconds = 0;
  let totalWeightGrams = 0;

  // Parse Bambu Studio slice_info.config format
  // It's typically XML or key=value format

  // Try XML parsing first
  if (content.includes('<?xml') || content.includes('<config')) {
    // Extract print time - Bambu Studio format: <key>estimated_print_time</key><value>12345</value>
    const printTimeMatch = content.match(/estimated_print_time[^>]*>[\s\S]*?<value[^>]*>(\d+)<\/value/i) 
      || content.match(/estimated_print_time[^>]*value="(\d+)"/i)
      || content.match(/print_time[^>]*>(\d+)<\//i);
    
    if (printTimeMatch) {
      printTimeSeconds = parseInt(printTimeMatch[1]) || 0;
    }

    // Extract filament info
    // Bambu Studio stores filament data in sections like:
    // <config_item key="filament_type" value="PLA"/>
    // or in structured blocks per extruder
    
    // Try to find filament weights
    const weightMatches = content.matchAll(/filament_weight_g[^>]*value="([^"]+)"/gi);
    const typeMatches = content.matchAll(/filament_type[^>]*value="([^"]+)"/gi);
    const colorMatches = content.matchAll(/filament_colour[^>]*value="([^"]+)"/gi);
    
    const weights = [...weightMatches].map(m => parseFloat(m[1]) || 0);
    const types = [...typeMatches].map(m => m[1]);
    const colors = [...colorMatches].map(m => m[1]);

    // Also try the used filament format: filament_used (in mm or grams)
    const usedMatches = content.matchAll(/filament_used[^>]*value="([^"]+)"/gi);
    const usedLengths = [...usedMatches].map(m => parseFloat(m[1]) || 0);

    const maxFilaments = Math.max(weights.length, types.length, usedLengths.length, 1);

    for (let i = 0; i < maxFilaments; i++) {
      const weight = weights[i] || 0;
      const usedLength = usedLengths[i] || 0;
      
      if (weight > 0 || usedLength > 0) {
        // Convert used length from mm to meters for reference
        const usedLengthM = usedLength / 1000;
        
        filaments.push({
          amsSlot: maxFilaments > 1 ? i : null,
          weightGrams: Math.round(weight * 100) / 100,
          type: types[i] || 'PLA',
          color: colors[i] || '#FFFFFF',
          usedLengthM: Math.round(usedLengthM * 100) / 100,
        });
        totalWeightGrams += weight;
      }
    }
  } else {
    // Try key=value format (INI-style)
    const lines = content.split('\n');
    const filamentData: Map<number, Record<string, string>> = new Map();

    let currentSection = -1;
    for (const line of lines) {
      const trimmed = line.trim();
      
      // Section header like [filament:0] or just [filament]
      const sectionMatch = trimmed.match(/^\[filament(?::(\d+))?\]/i);
      if (sectionMatch) {
        currentSection = sectionMatch[1] ? parseInt(sectionMatch[1]) : 0;
        if (!filamentData.has(currentSection)) {
          filamentData.set(currentSection, {});
        }
        continue;
      }

      // Key = value pairs
      const kvMatch = trimmed.match(/^(\w+)\s*=\s*(.+)$/);
      if (kvMatch && currentSection >= 0) {
        const data = filamentData.get(currentSection) || {};
        data[kvMatch[1]] = kvMatch[2].trim();
        filamentData.set(currentSection, data);
      }

      // Global print time
      const timeMatch = trimmed.match(/^estimated_print_time\s*=\s*(\d+)/i);
      if (timeMatch) {
        printTimeSeconds = parseInt(timeMatch[1]) || 0;
      }
    }

    // Build filament entries from parsed data
    for (const [slot, data] of filamentData) {
      const weight = parseFloat(data.filament_weight_g || data.weight || '0') || 0;
      const usedLength = parseFloat(data.filament_used || data.used || '0') || 0;
      
      if (weight > 0 || usedLength > 0) {
        filaments.push({
          amsSlot: filamentData.size > 1 ? slot : null,
          weightGrams: Math.round(weight * 100) / 100,
          type: data.filament_type || data.type || 'PLA',
          color: data.filament_colour || data.colour || '#FFFFFF',
          usedLengthM: Math.round((usedLength / 1000) * 100) / 100,
        });
        totalWeightGrams += weight;
      }
    }
  }

  // If we couldn't find any filament data but found print time, create a placeholder
  if (filaments.length === 0 && printTimeSeconds > 0) {
    filaments.push({
      amsSlot: null,
      weightGrams: 0,
      type: 'PLA',
      color: '#FFFFFF',
      usedLengthM: 0,
    });
  }

  return {
    fileName,
    printTimeSeconds,
    printTimeHours: Math.round((printTimeSeconds / 3600) * 100) / 100,
    filaments,
    totalWeightGrams: Math.round(totalWeightGrams * 100) / 100,
  };
}
