import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { extractZipToDir, parseCrxZipPayload } from './extensionManager.ts';

function buildMinimalZip(filename: string, content: string): Buffer {
  const nameBuf = Buffer.from(filename, 'utf8');
  const dataBuf = Buffer.from(content, 'utf8');
  const localHeader = Buffer.alloc(30 + nameBuf.length);
  localHeader.writeUInt32LE(0x04034b50, 0); // PK\x03\x04
  localHeader.writeUInt16LE(20, 4); // version needed
  localHeader.writeUInt16LE(0, 6); // flags
  localHeader.writeUInt16LE(0, 8); // store (uncompressed)
  localHeader.writeUInt32LE(0, 14); // crc32 ignored for store check
  localHeader.writeUInt32LE(dataBuf.length, 18); // comp size
  localHeader.writeUInt32LE(dataBuf.length, 22); // uncomp size
  localHeader.writeUInt16LE(nameBuf.length, 26); // name len
  localHeader.writeUInt16LE(0, 28); // extra len
  nameBuf.copy(localHeader, 30);

  const cdHeader = Buffer.alloc(46 + nameBuf.length);
  cdHeader.writeUInt32LE(0x02014b50, 0);
  cdHeader.writeUInt16LE(20, 4);
  cdHeader.writeUInt16LE(20, 6);
  cdHeader.writeUInt16LE(0, 8);
  cdHeader.writeUInt16LE(0, 10);
  cdHeader.writeUInt32LE(dataBuf.length, 20);
  cdHeader.writeUInt32LE(dataBuf.length, 24);
  cdHeader.writeUInt16LE(nameBuf.length, 28);
  cdHeader.writeUInt32LE(0, 42); // offset
  nameBuf.copy(cdHeader, 46);

  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(1, 8);
  eocd.writeUInt16LE(1, 10);
  eocd.writeUInt32LE(cdHeader.length, 12);
  eocd.writeUInt32LE(localHeader.length + dataBuf.length, 16);

  return Buffer.concat([localHeader, dataBuf, cdHeader, eocd]);
}

test('parseCrxZipPayload extracts ZIP payload from CRX3 and raw ZIP buffers', () => {
  const zip = buildMinimalZip('manifest.json', '{"name":"Test"}');
  const crx3Header = Buffer.alloc(16);
  crx3Header.write('Cr24', 0, 'ascii');
  crx3Header.writeUInt32LE(3, 4); // version 3
  crx3Header.writeUInt32LE(4, 8); // header length = 4 bytes
  const crx3 = Buffer.concat([crx3Header, zip]);

  const parsed = parseCrxZipPayload(crx3);
  assert.equal(parsed.readUInt32LE(0), 0x04034b50);
  assert.deepEqual(parsed, zip);

  const rawParsed = parseCrxZipPayload(zip);
  assert.deepEqual(rawParsed, zip);
});

test('extractZipToDir extracts manifest.json safely and rejects Zip-Slip paths', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'raven-ext-test-'));
  try {
    const zip = buildMinimalZip('manifest.json', '{"manifest_version":3,"name":"Demo"}');
    extractZipToDir(zip, tmpDir);
    const out = fs.readFileSync(path.join(tmpDir, 'manifest.json'), 'utf8');
    assert.equal(JSON.parse(out).name, 'Demo');

    const badZip = buildMinimalZip('../evil.txt', 'nope');
    const badExtracted = extractZipToDir(badZip, tmpDir);
    assert.deepEqual(badExtracted, []);
    assert.equal(fs.existsSync(path.resolve(tmpDir, '../evil.txt')), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
