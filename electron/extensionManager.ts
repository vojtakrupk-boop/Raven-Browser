import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
interface ElectronSessionLike {
  loadExtension(path: string, options?: { allowFileAccess?: boolean }): Promise<{ id: string; name?: string }>;
  removeExtension(id: string): void;
  getAllExtensions?(): Array<{ id: string }>;
}
type Session = ElectronSessionLike;
import {
  buildChromeWebStoreUrl,
  buildCrxDownloadUrl,
  isValidExtensionId,
  parseChromeExtensionId,
} from '../src/core/extensions';
import type { InstalledExtension } from '../src/core/types';

/**
 * Extracts the ZIP payload from a Chrome CRX2 or CRX3 buffer.
 * Also accepts raw ZIP buffers (PK\x03\x04) directly.
 */
export function parseCrxZipPayload(buffer: Buffer): Buffer {
  if (buffer.length < 16) {
    throw new Error('Stažený soubor rozšíření je poškozený nebo prázdný.');
  }

  // Raw ZIP already
  if (buffer[0] === 0x50 && buffer[1] === 0x4b && buffer[2] === 0x03 && buffer[3] === 0x04) {
    return buffer;
  }

  const magic = buffer.subarray(0, 4).toString('ascii');
  if (magic !== 'Cr24') {
    throw new Error('Soubor není platný balíček rozšíření Chrome (CRX/ZIP).');
  }

  const version = buffer.readUInt32LE(4);
  if (version === 2) {
    if (buffer.length < 16) throw new Error('Neplatná hlavička CRX2.');
    const pubKeyLen = buffer.readUInt32LE(8);
    const sigLen = buffer.readUInt32LE(12);
    const zipOffset = 16 + pubKeyLen + sigLen;
    if (zipOffset >= buffer.length) throw new Error('Poškozená data CRX2.');
    return buffer.subarray(zipOffset);
  }

  if (version === 3) {
    const headerLen = buffer.readUInt32LE(8);
    const zipOffset = 12 + headerLen;
    if (zipOffset >= buffer.length) throw new Error('Poškozená data CRX3.');
    return buffer.subarray(zipOffset);
  }

  throw new Error(`Nepodporovaná verze CRX balíčku: ${version}`);
}

function findEndOfCentralDirectory(zip: Buffer): number {
  const minOffset = Math.max(0, zip.length - 65557);
  for (let i = zip.length - 22; i >= minOffset; i -= 1) {
    if (zip.readUInt32LE(i) === 0x06054b50) {
      return i;
    }
  }
  return -1;
}

/**
 * Pure Node ZIP extractor supporting STORE (0) and DEFLATE (8),
 * with strict Zip-Slip path traversal protection.
 */
export function extractZipToDir(zipBuffer: Buffer, targetDir: string): string[] {
  const eocdOffset = findEndOfCentralDirectory(zipBuffer);
  if (eocdOffset === -1) {
    throw new Error('Nelze najít centrální adresář ZIP archivu.');
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = zipBuffer.readUInt32LE(eocdOffset + 16);
  const resolvedRoot = path.resolve(targetDir);
  fs.mkdirSync(resolvedRoot, { recursive: true });

  const extracted: string[] = [];
  let cursor = cdOffset;

  for (let i = 0; i < totalEntries; i += 1) {
    if (cursor + 46 > zipBuffer.length || zipBuffer.readUInt32LE(cursor) !== 0x02014b50) {
      break;
    }
    const compressionMethod = zipBuffer.readUInt16LE(cursor + 10);
    const compressedSize = zipBuffer.readUInt32LE(cursor + 20);
    const fileNameLen = zipBuffer.readUInt16LE(cursor + 28);
    const extraLen = zipBuffer.readUInt16LE(cursor + 30);
    const commentLen = zipBuffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cursor + 42);

    const rawName = zipBuffer.subarray(cursor + 46, cursor + 46 + fileNameLen).toString('utf8');
    cursor += 46 + fileNameLen + extraLen + commentLen;

    // Normalize and block path traversal / absolute paths / symlinks
    const safeRel = rawName.replace(/\\/g, '/').replace(/^\/+/, '');
    if (!safeRel || safeRel.includes('\0') || safeRel.split('/').includes('..')) {
      continue;
    }
    const destPath = path.resolve(resolvedRoot, safeRel);
    if (!destPath.startsWith(resolvedRoot + path.sep) && destPath !== resolvedRoot) {
      throw new Error(`Bezpečnostní chyba: nepovolená cesta v archivu (${rawName}).`);
    }

    if (safeRel.endsWith('/')) {
      fs.mkdirSync(destPath, { recursive: true });
      continue;
    }

    if (localHeaderOffset + 30 > zipBuffer.length || zipBuffer.readUInt32LE(localHeaderOffset) !== 0x04034b50) {
      continue;
    }
    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > zipBuffer.length) continue;

    const compressedData = zipBuffer.subarray(dataStart, dataEnd);
    let content: Buffer;
    if (compressionMethod === 0) {
      content = compressedData;
    } else if (compressionMethod === 8) {
      content = zlib.inflateRawSync(compressedData);
    } else {
      throw new Error(`Nepodporovaná metoda komprese (${compressionMethod}) pro ${safeRel}`);
    }

    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, content);
    extracted.push(safeRel);
  }

  return extracted;
}

interface StoredExtensionMeta extends InstalledExtension {
  loadedId?: string;
}

type ElectronExtensionsSession = Session & {
  extensions?: {
    loadExtension: (extPath: string, opts?: { allowFileAccess?: boolean }) => Promise<{ id: string; name?: string }>;
    removeExtension: (extId: string) => void;
    getAllExtensions: () => Array<{ id: string }>;
  };
  loadExtension?: (extPath: string, opts?: { allowFileAccess?: boolean }) => Promise<{ id: string; name?: string }>;
  removeExtension?: (extId: string) => void;
};

export class ExtensionManager {
  private readonly baseDir: string;
  private readonly registryPath: string;
  private readonly targetSession: ElectronExtensionsSession;
  private items: StoredExtensionMeta[] = [];

  constructor(userDataDir: string, targetSession: Session) {
    this.baseDir = path.join(userDataDir, 'extensions');
    this.registryPath = path.join(this.baseDir, 'registry.json');
    this.targetSession = targetSession as ElectronExtensionsSession;
    fs.mkdirSync(this.baseDir, { recursive: true });
    this.loadRegistry();
  }

  private loadRegistry(): void {
    try {
      if (!fs.existsSync(this.registryPath)) {
        this.items = [];
        return;
      }
      const raw = JSON.parse(fs.readFileSync(this.registryPath, 'utf8'));
      this.items = Array.isArray(raw) ? raw.filter((item) => item && isValidExtensionId(item.id)) : [];
    } catch {
      this.items = [];
    }
  }

  private saveRegistry(): void {
    fs.mkdirSync(this.baseDir, { recursive: true });
    fs.writeFileSync(this.registryPath, JSON.stringify(this.items, null, 2), 'utf8');
  }

  list(): InstalledExtension[] {
    return this.items.map(({ loadedId: _ignored, ...rest }) => rest);
  }

  private async loadIntoElectron(extDir: string): Promise<string | undefined> {
    if (this.targetSession.extensions?.loadExtension) {
      const loaded = await this.targetSession.extensions.loadExtension(extDir, { allowFileAccess: false });
      return loaded.id;
    }
    if (this.targetSession.loadExtension) {
      const loaded = await this.targetSession.loadExtension(extDir, { allowFileAccess: false });
      return loaded.id;
    }
    return undefined;
  }

  private removeFromElectron(loadedId: string | undefined): void {
    if (!loadedId) return;
    try {
      if (this.targetSession.extensions?.removeExtension) {
        this.targetSession.extensions.removeExtension(loadedId);
      } else if (this.targetSession.removeExtension) {
        this.targetSession.removeExtension(loadedId);
      }
    } catch {
      // ignore if not currently loaded
    }
  }

  async loadEnabledExtensions(): Promise<void> {
    for (const item of this.items) {
      if (!item.enabled) continue;
      const extDir = path.join(this.baseDir, item.id);
      if (!fs.existsSync(path.join(extDir, 'manifest.json'))) continue;
      try {
        item.loadedId = await this.loadIntoElectron(extDir);
      } catch {
        // Keep registry entry even if extension fails on newer Chromium version
      }
    }
    this.saveRegistry();
  }

  async installFromStore(input: string): Promise<{ ok: boolean; extension?: InstalledExtension; error?: string }> {
    const id = parseChromeExtensionId(input);
    if (!id) {
      return { ok: false, error: 'Zadejte platnou URL z Chrome Web Store nebo 32znakové ID rozšíření.' };
    }

    const chromeVersion = process.versions.chrome || '132.0.0.0';
    const downloadUrl = buildCrxDownloadUrl(id, chromeVersion);

    try {
      const response = await fetch(downloadUrl, {
        redirect: 'follow',
        headers: {
          'User-Agent': `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVersion} Safari/537.36`,
        },
      });
      if (!response.ok) {
        return { ok: false, error: `Chrome Web Store vrátil chybu ${response.status}.` };
      }
      const arrayBuf = await response.arrayBuffer();
      const crxBuf = Buffer.from(arrayBuf);
      const zipBuf = parseCrxZipPayload(crxBuf);

      const extDir = path.join(this.baseDir, id);
      if (fs.existsSync(extDir)) {
        fs.rmSync(extDir, { recursive: true, force: true });
      }
      extractZipToDir(zipBuf, extDir);

      const manifestPath = path.join(extDir, 'manifest.json');
      if (!fs.existsSync(manifestPath)) {
        fs.rmSync(extDir, { recursive: true, force: true });
        return { ok: false, error: 'Balíček neobsahuje soubor manifest.json.' };
      }

      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
        name?: string;
        version?: string;
        description?: string;
      };

      const resolveLocaleText = (value?: string): string => {
        if (!value) return '';
        const match = value.match(/^__MSG_([A-Za-z0-9_@]+)__$/);
        if (!match) return value;
        for (const loc of ['cs', 'en', 'en_US']) {
          const msgPath = path.join(extDir, '_locales', loc, 'messages.json');
          if (fs.existsSync(msgPath)) {
            try {
              const msgs = JSON.parse(fs.readFileSync(msgPath, 'utf8')) as Record<string, { message?: string }>;
              const found = msgs[match[1]]?.message || msgs[match[1].toLowerCase()]?.message;
              if (found) return found;
            } catch {
              // ignore locale parse error
            }
          }
        }
        return value;
      };

      const name = resolveLocaleText(manifest.name) || `Rozšíření ${id.slice(0, 6)}`;
      const description = resolveLocaleText(manifest.description) || '';
      const version = manifest.version || '1.0';

      const loadedId = await this.loadIntoElectron(extDir);

      const entry: StoredExtensionMeta = {
        id,
        name,
        version,
        description,
        enabled: true,
        installedAt: Date.now(),
        storeUrl: buildChromeWebStoreUrl(id),
        source: 'native',
        loadedId,
      };

      this.items = [entry, ...this.items.filter((x) => x.id !== id)];
      this.saveRegistry();

      const { loadedId: _ignored, ...publicExt } = entry;
      return { ok: true, extension: publicExt };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Instalace rozšíření selhala.',
      };
    }
  }

  async toggle(id: string, enabled: boolean): Promise<{ ok: boolean; error?: string }> {
    const item = this.items.find((x) => x.id === id);
    if (!item) return { ok: false, error: 'Rozšíření nebylo nalezeno.' };

    item.enabled = enabled;
    const extDir = path.join(this.baseDir, item.id);

    try {
      if (!enabled) {
        this.removeFromElectron(item.loadedId);
        item.loadedId = undefined;
      } else if (fs.existsSync(path.join(extDir, 'manifest.json'))) {
        item.loadedId = await this.loadIntoElectron(extDir);
      }
      this.saveRegistry();
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : 'Změna stavu rozšíření selhala.',
      };
    }
  }

  remove(id: string): { ok: boolean } {
    const item = this.items.find((x) => x.id === id);
    if (item) {
      this.removeFromElectron(item.loadedId);
    }
    this.items = this.items.filter((x) => x.id !== id);
    const extDir = path.join(this.baseDir, id);
    if (fs.existsSync(extDir)) {
      fs.rmSync(extDir, { recursive: true, force: true });
    }
    this.saveRegistry();
    return { ok: true };
  }
}
