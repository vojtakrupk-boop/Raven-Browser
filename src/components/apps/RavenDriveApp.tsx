import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronRight,
  Clock,
  Cloud,
  Download,
  File,
  FileImage,
  FileText,
  Folder,
  FolderPlus,
  HardDrive,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DriveItem,
  deleteDriveBlob,
  formatBytesCs,
  getDriveBlob,
  loadDriveItems,
  putDriveBlob,
  saveDriveItems,
} from '../../core/driveStorage';
import {
  deleteDriveItemFromCloud,
  loadDriveFromCloud,
  mergeByIdLatest,
  saveDriveItemToCloud,
} from '../../core/cloudSync';

type DriveSection = 'my-drive' | 'starred' | 'recent' | 'trash';
type ViewMode = 'grid' | 'list';

const STORAGE_QUOTA_BYTES = 250 * 1024 * 1024;

interface RavenDriveAppProps {
  authUser?: User | null;
}

function isTextEditable(item: DriveItem): boolean {
  return (
    item.kind === 'document' ||
    item.mimeType.startsWith('text/') ||
    item.name.endsWith('.txt') ||
    item.name.endsWith('.md') ||
    item.name.endsWith('.json')
  );
}

export const RavenDriveApp: React.FC<RavenDriveAppProps> = ({ authUser }) => {
  const [items, setItems] = useState<DriveItem[]>(() => loadDriveItems());
  const [section, setSection] = useState<DriveSection>('my-drive');
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);

  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [renameTarget, setRenameTarget] = useState<DriveItem | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [activeDoc, setActiveDoc] = useState<DriveItem | null>(null);
  const [docTitle, setDocTitle] = useState('');
  const [docContent, setDocContent] = useState('');
  const [previewItem, setPreviewItem] = useState<{ item: DriveItem; objectUrl: string } | null>(
    null
  );

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    saveDriveItems(items);
  }, [items]);

  // Hydrate & merge Drive metadata/text documents from Firestore when signed in
  useEffect(() => {
    if (!authUser) {
      setCloudSynced(false);
      return;
    }
    let cancelled = false;
    loadDriveFromCloud(authUser.uid)
      .then((cloudItems) => {
        if (cancelled) return;
        setItems((prev) => mergeByIdLatest(prev, cloudItems));
        setCloudSynced(true);
      })
      .catch(() => {
        if (!cancelled) setCloudSynced(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authUser]);

  const syncItemToCloud = (item: DriveItem) => {
    if (authUser && authUser.emailVerified) {
      saveDriveItemToCloud(authUser.uid, item).catch(() => {});
    }
  };

  const removeItemFromCloud = (id: string) => {
    if (authUser && authUser.emailVerified) {
      deleteDriveItemFromCloud(authUser.uid, id).catch(() => {});
    }
  };

  useEffect(() => {
    return () => {
      if (previewItem?.objectUrl) {
        URL.revokeObjectURL(previewItem.objectUrl);
      }
    };
  }, [previewItem]);

  const totalUsedBytes = useMemo(
    () => items.reduce((acc, item) => acc + (item.sizeBytes || 0), 0),
    [items]
  );

  const breadcrumbs = useMemo(() => {
    if (section !== 'my-drive') return [];
    const chain: DriveItem[] = [];
    let cursor = currentFolderId;
    const guard = new Set<string>();
    while (cursor && !guard.has(cursor)) {
      guard.add(cursor);
      const found = items.find((i) => i.id === cursor && i.kind === 'folder');
      if (!found) break;
      chain.unshift(found);
      cursor = found.parentId;
    }
    return chain;
  }, [items, currentFolderId, section]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = items;

    if (section === 'trash') {
      list = list.filter((i) => i.trashed);
    } else {
      list = list.filter((i) => !i.trashed);
      if (section === 'starred') {
        list = list.filter((i) => i.starred);
      } else if (section === 'recent') {
        list = [...list].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 24);
      } else if (!q) {
        list = list.filter((i) => i.parentId === currentFolderId);
      }
    }

    if (q) {
      list = list.filter((i) => i.name.toLowerCase().includes(q));
    }

    return [...list].sort((a, b) => {
      if (a.kind === 'folder' && b.kind !== 'folder') return -1;
      if (a.kind !== 'folder' && b.kind === 'folder') return 1;
      return b.updatedAt - a.updatedAt;
    });
  }, [items, section, currentFolderId, searchQuery]);

  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newFolderName.trim();
    if (!name) return;
    const now = Date.now();
    const folder: DriveItem = {
      id: `folder-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      kind: 'folder',
      parentId: section === 'my-drive' ? currentFolderId : null,
      mimeType: 'inode/directory',
      sizeBytes: 0,
      starred: false,
      trashed: false,
      createdAt: now,
      updatedAt: now,
    };
    setItems((prev) => [folder, ...prev]);
    syncItemToCloud(folder);
    setNewFolderName('');
    setFolderModalOpen(false);
    setSection('my-drive');
  };

  const handleCreateDocument = () => {
    const now = Date.now();
    const docItem: DriveItem = {
      id: `doc-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name: 'Nový dokument.txt',
      kind: 'document',
      parentId: section === 'my-drive' ? currentFolderId : null,
      mimeType: 'text/plain',
      sizeBytes: 0,
      starred: false,
      trashed: false,
      createdAt: now,
      updatedAt: now,
      textContent: '',
    };
    setItems((prev) => [docItem, ...prev]);
    syncItemToCloud(docItem);
    setActiveDoc(docItem);
    setDocTitle(docItem.name);
    setDocContent('');
    setNewMenuOpen(false);
    setSection('my-drive');
  };

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const parentId = section === 'my-drive' ? currentFolderId : null;
    const created: DriveItem[] = [];

    for (const file of files) {
      const now = Date.now();
      const id = `file-${now}-${Math.random().toString(36).slice(2, 7)}`;
      const isText =
        file.type.startsWith('text/') ||
        file.name.endsWith('.txt') ||
        file.name.endsWith('.md') ||
        file.name.endsWith('.json');

      if (isText && file.size < 200 * 1024) {
        const text = await file.text();
        const item: DriveItem = {
          id,
          name: file.name,
          kind: 'document',
          parentId,
          mimeType: file.type || 'text/plain',
          sizeBytes: file.size,
          starred: false,
          trashed: false,
          createdAt: now,
          updatedAt: now,
          textContent: text,
        };
        created.push(item);
        syncItemToCloud(item);
      } else {
        const stored = await putDriveBlob(id, file);
        const item: DriveItem = {
          id,
          name: file.name,
          kind: 'file',
          parentId,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          starred: false,
          trashed: false,
          createdAt: now,
          updatedAt: now,
          hasBlob: stored,
        };
        created.push(item);
        syncItemToCloud(item);
      }
    }

    setItems((prev) => [...created, ...prev]);
    setSection('my-drive');
    setNewMenuOpen(false);
  };

  const handleOpenItem = async (item: DriveItem) => {
    if (item.trashed) return;
    if (item.kind === 'folder') {
      setSection('my-drive');
      setCurrentFolderId(item.id);
      setSearchQuery('');
      return;
    }
    if (isTextEditable(item)) {
      setActiveDoc(item);
      setDocTitle(item.name);
      setDocContent(item.textContent ?? '');
      return;
    }
    if (item.hasBlob) {
      const blob = await getDriveBlob(item.id);
      if (blob) {
        if (previewItem?.objectUrl) URL.revokeObjectURL(previewItem.objectUrl);
        const url = URL.createObjectURL(blob);
        setPreviewItem({ item, objectUrl: url });
      }
    }
  };

  const handleSaveDoc = () => {
    if (!activeDoc) return;
    const cleanName = docTitle.trim() || 'Bez názvu.txt';
    const byteSize = new Blob([docContent]).size;
    const updated: DriveItem = {
      ...activeDoc,
      name: cleanName,
      textContent: docContent,
      sizeBytes: byteSize,
      updatedAt: Date.now(),
    };
    setItems((prev) => prev.map((i) => (i.id === activeDoc.id ? updated : i)));
    syncItemToCloud(updated);
    setActiveDoc(null);
  };

  const handleDownloadItem = async (item: DriveItem) => {
    let blob: Blob | null = null;
    if (item.hasBlob) {
      blob = await getDriveBlob(item.id);
    } else if (item.textContent !== undefined) {
      blob = new Blob([item.textContent], { type: item.mimeType || 'text/plain;charset=utf-8' });
    }
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const toggleStar = (id: string) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const next = { ...i, starred: !i.starred, updatedAt: Date.now() };
        syncItemToCloud(next);
        return next;
      })
    );
  };

  const moveToTrash = (id: string) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const next = { ...i, trashed: true, updatedAt: Date.now() };
        syncItemToCloud(next);
        return next;
      })
    );
  };

  const restoreFromTrash = (id: string) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const next = { ...i, trashed: false, updatedAt: Date.now() };
        syncItemToCloud(next);
        return next;
      })
    );
  };

  const deletePermanently = async (id: string) => {
    const target = items.find((i) => i.id === id);
    if (target?.hasBlob) {
      await deleteDriveBlob(id);
    }
    const childIds = items.filter((i) => i.parentId === id).map((i) => i.id);
    removeItemFromCloud(id);
    for (const cid of childIds) removeItemFromCloud(cid);
    setItems((prev) => prev.filter((i) => i.id !== id && i.parentId !== id));
  };

  const emptyTrash = async () => {
    const trashed = items.filter((i) => i.trashed);
    for (const item of trashed) {
      if (item.hasBlob) await deleteDriveBlob(item.id);
      removeItemFromCloud(item.id);
    }
    setItems((prev) => prev.filter((i) => !i.trashed));
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    const clean = renameValue.trim();
    if (!clean) return;
    const updated: DriveItem = { ...renameTarget, name: clean, updatedAt: Date.now() };
    setItems((prev) => prev.map((i) => (i.id === renameTarget.id ? updated : i)));
    syncItemToCloud(updated);
    setRenameTarget(null);
  };

  const renderItemIcon = (item: DriveItem) => {
    if (item.kind === 'folder') {
      return <Folder className="w-5 h-5 text-[#5F6368] dark:text-[#C4C7C5] fill-current/80" />;
    }
    if (item.mimeType.startsWith('image/')) {
      return <FileImage className="w-5 h-5 text-rose-500" />;
    }
    if (isTextEditable(item)) {
      return <FileText className="w-5 h-5 text-[#1A73E8] dark:text-[#8AB4F8]" />;
    }
    return <File className="w-5 h-5 text-[#5F6368] dark:text-[#9AA0A6]" />;
  };

  const storagePercent = Math.min(100, Math.round((totalUsedBytes / STORAGE_QUOTA_BYTES) * 100));

  return (
    <div
      className="min-h-full bg-[#F8F9FA] dark:bg-[#1B1C1D] text-[#202124] dark:text-[#E8EAED] flex flex-col"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        void handleUploadFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleUploadFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Google Drive Top Header */}
      <header className="h-16 px-4 sm:px-6 flex items-center justify-between gap-4 bg-[#F8F9FA] dark:bg-[#1B1C1D] shrink-0">
        <div className="flex items-center gap-2.5 w-[210px] shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#1A73E8] text-white flex items-center justify-center">
            <HardDrive className="w-5 h-5" />
          </div>
          <h1 className="text-[20px] font-normal tracking-[-0.015em]">Disk</h1>
        </div>

        <div className="relative flex-1 max-w-[680px]">
          <Search className="w-4 h-4 text-[#5F6368] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Hledat na Disku"
            className="w-full h-11 pl-11 pr-4 rounded-full bg-[#E9EEF6] dark:bg-[#282A2C] text-[14.5px] text-[#202124] dark:text-[#E8EAED] placeholder:text-[#5F6368] focus:outline-none focus:bg-white dark:focus:bg-[#303134] focus:shadow-md transition"
          />
        </div>

        <div className="hidden md:flex items-center gap-2 shrink-0">
          {authUser && cloudSynced && (
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#5F6368] dark:text-[#9AA0A6]">
              <Cloud className="w-4 h-4 text-emerald-500" />
              Synchronizováno
            </span>
          )}
        </div>
      </header>

      <div className="flex-1 flex min-h-0 px-2 sm:px-4 pb-4 gap-2 sm:gap-4">
        {/* Left Navigation Rail */}
        <aside className="hidden md:flex w-[228px] shrink-0 flex-col py-2 pr-2">
          <div className="relative mb-4 px-2">
            <button
              type="button"
              onClick={() => setNewMenuOpen((o) => !o)}
              className="inline-flex items-center gap-2.5 h-12 px-5 rounded-2xl bg-white dark:bg-[#2D2F31] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043] border border-[#DADCE0]/60 dark:border-transparent shadow-md text-[14px] font-medium transition active:scale-[0.98] cursor-pointer"
            >
              <Plus className="w-5 h-5 text-[#1A73E8] dark:text-[#8AB4F8]" />
              Nový
            </button>

            <AnimatePresence>
              {newMenuOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="absolute left-2 top-full mt-2 w-[230px] rounded-2xl bg-white dark:bg-[#292A2D] border border-[#DADCE0] dark:border-[#3C4043] shadow-xl p-1.5 z-20"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setNewMenuOpen(false);
                      setFolderModalOpen(true);
                    }}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] cursor-pointer"
                  >
                    <FolderPlus className="w-4 h-4 text-[#5F6368] dark:text-[#9AA0A6]" />
                    Nová složka
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateDocument}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-[#1A73E8] dark:text-[#8AB4F8]" />
                    Nový dokument
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNewMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[13.5px] hover:bg-[#F1F3F4] dark:hover:bg-[#303134] cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-emerald-500" />
                    Nahrát soubor
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <nav className="space-y-0.5 pr-2">
            {[
              { id: 'my-drive' as const, label: 'Můj disk', icon: HardDrive },
              { id: 'recent' as const, label: 'Nedávné', icon: Clock },
              { id: 'starred' as const, label: 'S hvězdičkou', icon: Star },
              { id: 'trash' as const, label: 'Koš', icon: Trash2 },
            ].map((nav) => {
              const Icon = nav.icon;
              const active = section === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => {
                    setSection(nav.id);
                    if (nav.id !== 'my-drive') setCurrentFolderId(null);
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-2 rounded-r-full text-[13.5px] transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#C2E7FF] dark:bg-[#004A77] text-[#001D35] dark:text-[#C2E7FF] font-medium'
                      : 'text-[#444746] dark:text-[#C4C7C5] hover:bg-[#E1E5EA]/70 dark:hover:bg-[#2D2F31]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {nav.label}
                </button>
              );
            })}
          </nav>

          <div className="mt-6 px-4">
            <div className="h-1 rounded-full bg-[#DADCE0] dark:bg-[#3C4043] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8] transition-all"
                style={{ width: `${Math.max(storagePercent, totalUsedBytes > 0 ? 4 : 0)}%` }}
              />
            </div>
            <p className="mt-2 text-[12px] text-[#5F6368] dark:text-[#9AA0A6]">
              Využito {formatBytesCs(totalUsedBytes)} z {formatBytesCs(STORAGE_QUOTA_BYTES)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
              {authUser && cloudSynced
                ? 'Dokumenty a složky v cloudu'
                : 'Uloženo lokálně v zařízení'}
            </p>
          </div>
        </aside>

        {/* Main White/Dark Rounded Drive Surface */}
        <main className="flex-1 min-w-0 rounded-3xl bg-white dark:bg-[#202124] border border-[#E8EAED] dark:border-[#303134] p-5 sm:p-6 min-h-[520px] relative">
          {isDragging && (
            <div className="absolute inset-3 z-30 rounded-2xl border-2 border-dashed border-[#1A73E8] bg-[#E8F0FE]/90 dark:bg-[#1A73E8]/15 flex flex-col items-center justify-center pointer-events-none">
              <Upload className="w-10 h-10 text-[#1A73E8] dark:text-[#8AB4F8] mb-2" />
              <p className="text-base font-medium text-[#1A73E8] dark:text-white">
                Pusťte soubory pro nahrání
              </p>
            </div>
          )}

          {/* Breadcrumbs + View Switcher */}
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center flex-wrap gap-1 text-[20px] font-normal">
              <button
                type="button"
                onClick={() => {
                  setCurrentFolderId(null);
                  if (section !== 'my-drive') setSection('my-drive');
                }}
                className="px-2 py-1 rounded-full hover:bg-[#F1F3F4] dark:hover:bg-[#303134] cursor-pointer"
              >
                {section === 'my-drive'
                  ? 'Můj disk'
                  : section === 'starred'
                    ? 'S hvězdičkou'
                    : section === 'recent'
                      ? 'Nedávné'
                      : 'Koš'}
              </button>
              {breadcrumbs.map((folder) => (
                <React.Fragment key={folder.id}>
                  <ChevronRight className="w-5 h-5 text-[#5F6368]" />
                  <button
                    type="button"
                    onClick={() => setCurrentFolderId(folder.id)}
                    className="px-2 py-1 rounded-full hover:bg-[#F1F3F4] dark:hover:bg-[#303134] cursor-pointer"
                  >
                    {folder.name}
                  </button>
                </React.Fragment>
              ))}
            </div>

            <div className="flex items-center gap-2">
              {section === 'trash' && visibleItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => void emptyTrash()}
                  className="px-3.5 py-1.5 rounded-full text-xs font-medium text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                >
                  Vysypat koš
                </button>
              )}
              <div className="inline-flex rounded-full border border-[#DADCE0] dark:border-[#3C4043] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  aria-label="Seznam"
                  className={`px-3 py-1.5 cursor-pointer transition ${
                    viewMode === 'list'
                      ? 'bg-[#C2E7FF] text-[#001D35] dark:bg-[#004A77] dark:text-[#C2E7FF]'
                      : 'hover:bg-[#F1F3F4] dark:hover:bg-[#303134]'
                  }`}
                >
                  <List className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Mřížka"
                  className={`px-3 py-1.5 cursor-pointer transition ${
                    viewMode === 'grid'
                      ? 'bg-[#C2E7FF] text-[#001D35] dark:bg-[#004A77] dark:text-[#C2E7FF]'
                      : 'hover:bg-[#F1F3F4] dark:hover:bg-[#303134]'
                  }`}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Quick Actions */}
          <div className="flex md:hidden items-center gap-2 mb-4 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={handleCreateDocument}
              className="px-3.5 py-1.5 rounded-full bg-[#1A73E8] text-white text-xs font-medium shrink-0 cursor-pointer"
            >
              + Dokument
            </button>
            <button
              type="button"
              onClick={() => setFolderModalOpen(true)}
              className="px-3.5 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#303134] text-xs font-medium shrink-0 cursor-pointer"
            >
              + Složka
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-3.5 py-1.5 rounded-full bg-[#F1F3F4] dark:bg-[#303134] text-xs font-medium shrink-0 cursor-pointer"
            >
              Nahrát
            </button>
          </div>

          {visibleItems.length === 0 ? (
            <div className="py-20 text-center">
              <HardDrive className="w-12 h-12 text-[#DADCE0] dark:text-[#3C4043] mx-auto mb-3" />
              <p className="text-[15px] font-medium text-[#5F6368] dark:text-[#9AA0A6]">
                {section === 'trash' ? 'Koš je prázdný' : 'Zatím žádné položky'}
              </p>
              {section !== 'trash' && (
                <p className="text-[13px] text-[#5F6368] dark:text-[#9AA0A6] mt-1">
                  Přetáhněte soubory sem nebo klikněte na tlačítko Nový.
                </p>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
              {visibleItems.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16 }}
                  className="group rounded-2xl bg-[#F0F4F9] dark:bg-[#282A2C] hover:bg-[#E1E7F0] dark:hover:bg-[#333537] transition-colors p-3.5 flex flex-col gap-3"
                >
                  <button
                    type="button"
                    onClick={() => void handleOpenItem(item)}
                    className="text-left flex items-center gap-3 cursor-pointer min-w-0"
                  >
                    <div className="shrink-0">{renderItemIcon(item)}</div>
                    <p className="text-[13.5px] font-medium truncate flex-1">{item.name}</p>
                  </button>

                  {item.kind === 'document' && item.textContent !== undefined && (
                    <button
                      type="button"
                      onClick={() => void handleOpenItem(item)}
                      className="h-20 rounded-xl bg-white dark:bg-[#1E1F22] p-3 text-left text-[11px] leading-relaxed text-[#5F6368] dark:text-[#9AA0A6] overflow-hidden cursor-pointer"
                    >
                      {item.textContent || 'Prázdný dokument…'}
                    </button>
                  )}

                  <div className="flex items-center justify-between text-[11px] text-[#5F6368] dark:text-[#9AA0A6]">
                    <span className="inline-flex items-center gap-1">
                      {authUser && cloudSynced && !item.hasBlob && (
                        <span title="Uloženo v cloudu" className="inline-flex">
                          <Cloud className="w-3 h-3 text-emerald-500" />
                        </span>
                      )}
                      {item.kind === 'folder' ? 'Složka' : formatBytesCs(item.sizeBytes)}
                      {item.hasBlob ? ' · lokální' : ''}
                    </span>
                    <div className="flex items-center gap-0.5">
                      {!item.trashed ? (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleStar(item.id)}
                            title="Hvězdička"
                            className={`p-1 rounded-full cursor-pointer ${
                              item.starred ? 'text-amber-500' : 'hover:text-amber-500'
                            }`}
                          >
                            <Star className={`w-3.5 h-3.5 ${item.starred ? 'fill-current' : ''}`} />
                          </button>
                          {item.kind !== 'folder' && (
                            <button
                              type="button"
                              onClick={() => void handleDownloadItem(item)}
                              title="Stáhnout"
                              className="p-1 rounded-full hover:text-[#1A73E8] cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setRenameTarget(item);
                              setRenameValue(item.name);
                            }}
                            title="Přejmenovat"
                            className="p-1 rounded-full hover:text-[#202124] dark:hover:text-white cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => moveToTrash(item.id)}
                            title="Koš"
                            className="p-1 rounded-full hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => restoreFromTrash(item.id)}
                            title="Obnovit"
                            className="p-1 rounded-full text-emerald-600 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deletePermanently(item.id)}
                            title="Smazat trvale"
                            className="p-1 rounded-full text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-[#E8EAED] dark:divide-[#303134]">
              <div className="grid grid-cols-12 px-3 pb-2 text-[12px] font-medium text-[#5F6368] dark:text-[#9AA0A6]">
                <span className="col-span-6">Název</span>
                <span className="col-span-2 hidden sm:block">Upraveno</span>
                <span className="col-span-2 hidden sm:block">Velikost</span>
                <span className="col-span-6 sm:col-span-2 text-right">Akce</span>
              </div>
              {visibleItems.map((item) => (
                <div
                  key={item.id}
                  className="grid grid-cols-12 items-center px-3 py-2.5 hover:bg-[#F1F3F4] dark:hover:bg-[#2A2B2E] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => void handleOpenItem(item)}
                    className="col-span-6 flex items-center gap-3 min-w-0 text-left cursor-pointer"
                  >
                    {renderItemIcon(item)}
                    <span className="text-[13.5px] font-medium truncate">{item.name}</span>
                  </button>
                  <span className="col-span-2 hidden sm:block text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                    {new Date(item.updatedAt).toLocaleDateString('cs-CZ')}
                  </span>
                  <span className="col-span-2 hidden sm:block text-[12.5px] text-[#5F6368] dark:text-[#9AA0A6]">
                    {item.kind === 'folder' ? '—' : formatBytesCs(item.sizeBytes)}
                  </span>
                  <div className="col-span-6 sm:col-span-2 flex items-center justify-end gap-0.5">
                    {!item.trashed ? (
                      <>
                        <button
                          type="button"
                          onClick={() => toggleStar(item.id)}
                          className={`p-1.5 rounded-full cursor-pointer ${
                            item.starred ? 'text-amber-500' : 'text-[#5F6368] hover:text-amber-500'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${item.starred ? 'fill-current' : ''}`} />
                        </button>
                        {item.kind !== 'folder' && (
                          <button
                            type="button"
                            onClick={() => void handleDownloadItem(item)}
                            className="p-1.5 rounded-full text-[#5F6368] hover:text-[#1A73E8] cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => moveToTrash(item.id)}
                          className="p-1.5 rounded-full text-[#5F6368] hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => restoreFromTrash(item.id)}
                          className="p-1.5 rounded-full text-emerald-600 cursor-pointer"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deletePermanently(item.id)}
                          className="p-1.5 rounded-full text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* New Folder Modal */}
      <AnimatePresence>
        {folderModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
            onClick={() => setFolderModalOpen(false)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onSubmit={handleCreateFolder}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#292A2D] shadow-2xl p-6"
            >
              <h2 className="text-lg font-medium mb-4">Nová složka</h2>
              <input
                type="text"
                required
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Složka bez názvu"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F1F3F4] dark:bg-[#202124] text-sm focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
              />
              <div className="flex justify-end gap-2 mt-5">
                <button
                  type="button"
                  onClick={() => setFolderModalOpen(false)}
                  className="px-4 py-2 rounded-full text-sm text-[#5F6368] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043] cursor-pointer"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8] dark:text-[#202124] text-white text-sm font-medium cursor-pointer"
                >
                  Vytvořit
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Rename Modal */}
      <AnimatePresence>
        {renameTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
            onClick={() => setRenameTarget(null)}
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onSubmit={handleRenameSubmit}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#292A2D] shadow-2xl p-6"
            >
              <h2 className="text-lg font-medium mb-4">Přejmenovat</h2>
              <input
                type="text"
                required
                autoFocus
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#F1F3F4] dark:bg-[#202124] text-sm focus:outline-none focus:ring-2 focus:ring-[#1A73E8]"
              />
              <div className="flex justify-end gap-2 mt-5">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="px-4 py-2 rounded-full text-sm text-[#5F6368] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043] cursor-pointer"
                >
                  Zrušit
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8] dark:text-[#202124] text-white text-sm font-medium cursor-pointer"
                >
                  Uložit
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inline Document Editor */}
      <AnimatePresence>
        {activeDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => setActiveDoc(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-3xl bg-white dark:bg-[#292A2D] shadow-2xl p-6 flex flex-col max-h-[86vh]"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <input
                  type="text"
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  className="flex-1 text-lg font-medium bg-transparent border-b border-transparent focus:border-[#1A73E8] pb-1 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setActiveDoc(null)}
                  className="p-1.5 rounded-full text-[#5F6368] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <textarea
                value={docContent}
                onChange={(e) => setDocContent(e.target.value)}
                rows={14}
                placeholder="Začněte psát…"
                className="flex-1 w-full p-4 rounded-2xl bg-[#F8F9FA] dark:bg-[#202124] text-[14.5px] leading-relaxed focus:outline-none resize-none"
              />

              <div className="flex items-center justify-between mt-4">
                <span className="text-xs text-[#5F6368] dark:text-[#9AA0A6]">
                  {docContent.length} znaků
                  {authUser && cloudSynced ? ' · synchronizace do cloudu' : ''}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveDoc(null)}
                    className="px-4 py-2 rounded-full text-sm text-[#5F6368] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043] cursor-pointer"
                  >
                    Zavřít
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveDoc}
                    className="px-5 py-2 rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8] dark:text-[#202124] text-white text-sm font-medium cursor-pointer"
                  >
                    Uložit
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Preview Modal */}
      <AnimatePresence>
        {previewItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
            onClick={() => setPreviewItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl rounded-3xl bg-white dark:bg-[#292A2D] shadow-2xl p-5 flex flex-col max-h-[86vh]"
            >
              <div className="flex items-center justify-between gap-3 mb-4">
                <div className="min-w-0">
                  <h2 className="text-base font-medium truncate">{previewItem.item.name}</h2>
                  <p className="text-xs text-[#5F6368]">{formatBytesCs(previewItem.item.sizeBytes)} · lokální soubor</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDownloadItem(previewItem.item)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#1A73E8] dark:bg-[#8AB4F8] dark:text-[#202124] text-white text-xs font-medium cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Stáhnout
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewItem(null)}
                    className="p-1.5 rounded-full text-[#5F6368] hover:bg-[#F1F3F4] dark:hover:bg-[#3C4043] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto rounded-2xl bg-[#F8F9FA] dark:bg-[#202124] flex items-center justify-center p-4">
                {previewItem.item.mimeType.startsWith('image/') ? (
                  <img
                    src={previewItem.objectUrl}
                    alt={previewItem.item.name}
                    className="max-h-[65vh] max-w-full rounded-xl object-contain"
                  />
                ) : previewItem.item.mimeType === 'application/pdf' ? (
                  <iframe
                    src={previewItem.objectUrl}
                    title={previewItem.item.name}
                    className="w-full h-[65vh] rounded-xl border-0"
                  />
                ) : (
                  <div className="text-center py-12">
                    <File className="w-12 h-12 text-[#9AA0A6] mx-auto mb-3" />
                    <p className="text-sm text-[#5F6368] dark:text-[#9AA0A6]">
                      Náhled tohoto souboru není dostupný. Můžete jej stáhnout do počítače.
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
