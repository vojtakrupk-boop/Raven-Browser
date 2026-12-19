import { BrowserWindow, WebContentsView, app, session, shell } from 'electron';
import type { Session } from 'electron';
import path from 'node:path';
import { ExtensionManager } from './extensionManager.ts';
import {
  buildCleanChromeUserAgent,
  rewriteCleanBrowserHeaders,
  shouldAllowAuthPopup,
} from './sessionPolicy.ts';
import {
  COSMETIC_AD_CSS,
  YOUTUBE_AD_CSS,
  YOUTUBE_AD_SKIP_SCRIPT,
  evaluateNetworkBlock,
  isAllowedNavigationUrl,
  isHostAllowlisted,
  isYouTubeUrl,
  type AdBlockMode,
} from './trackerBlocker.ts';

export interface ViewportBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DesktopPrivacyConfig {
  blockTrackers: boolean;
  blockAds?: boolean;
  adBlockMode?: AdBlockMode;
  adBlockAllowlist?: string[];
  httpsOnly?: boolean;
  blockPopups: boolean;
  permissions: {
    location: 'ask' | 'block' | 'allow';
    camera: 'ask' | 'block' | 'allow';
    microphone: 'ask' | 'block' | 'allow';
    notifications: 'ask' | 'block' | 'allow';
    popups: 'block' | 'allow';
  };
}

interface ManagedTabView {
  tabId: string;
  isAnonymous: boolean;
  view: WebContentsView;
  lastUrl: string;
}

export class ChromiumTabManager {
  private readonly mainWindow: BrowserWindow;
  private readonly tabs = new Map<string, ManagedTabView>();
  private readonly downloadPathsById = new Map<string, string>();
  private readonly configuredSessions = new WeakSet<Session>();
  private readonly cleanUserAgent: string;
  private readonly extensionManager: ExtensionManager;
  private activeTabId: string | null = null;
  private bounds: ViewportBounds = { x: 0, y: 84, width: 1280, height: 720 };
  private isVisible = false;
  private cookieFlushTimer: NodeJS.Timeout | null = null;
  private privacy: DesktopPrivacyConfig = {
    blockTrackers: true,
    blockAds: true,
    adBlockMode: 'standard',
    adBlockAllowlist: [],
    httpsOnly: true,
    blockPopups: true,
    permissions: {
      location: 'ask',
      camera: 'ask',
      microphone: 'ask',
      notifications: 'block',
      popups: 'block',
    },
  };

  constructor(mainWindow: BrowserWindow) {
    this.mainWindow = mainWindow;
    this.cleanUserAgent = buildCleanChromeUserAgent(app.userAgentFallback || '');
    app.userAgentFallback = this.cleanUserAgent;
    const mainSession = session.fromPartition('persist:raven-main');
    this.configureSession(session.defaultSession, false);
    this.configureSession(mainSession, false);
    this.configureSession(session.fromPartition('raven-anonymous'), true);
    this.extensionManager = new ExtensionManager(app.getPath('userData'), mainSession);
    this.extensionManager.loadEnabledExtensions().catch(() => {});
  }

  public getExtensionManager(): ExtensionManager {
    return this.extensionManager;
  }

  public updatePrivacyConfig(config: Partial<DesktopPrivacyConfig>) {
    this.privacy = {
      ...this.privacy,
      ...config,
      permissions: {
        ...this.privacy.permissions,
        ...(config.permissions || {}),
      },
    };
  }

  private scheduleCookieFlush(delayMs = 900) {
    if (this.cookieFlushTimer) return;
    this.cookieFlushTimer = setTimeout(() => {
      this.cookieFlushTimer = null;
      session.fromPartition('persist:raven-main').cookies.flushStore().catch(() => {});
    }, delayMs);
  }

  private sendToUi(channel: string, payload: unknown) {
    if (!this.mainWindow.isDestroyed() && !this.mainWindow.webContents.isDestroyed()) {
      this.mainWindow.webContents.send(channel, payload);
    }
  }

  private configureSession(ses: Session, isAnonymous: boolean) {
    if (this.configuredSessions.has(ses)) return;
    this.configuredSessions.add(ses);

    // Use a clean Chromium User-Agent + Sec-CH-UA "Google Chrome" hints so Google, Seznam, Alza and SSO portals accept sign-in natively
    ses.setUserAgent(this.cleanUserAgent);
    ses.webRequest.onBeforeSendHeaders({ urls: ['http://*/*', 'https://*/*'] }, (details, callback) => {
      const requestHeaders = rewriteCleanBrowserHeaders(
        details.requestHeaders,
        this.cleanUserAgent,
        process.versions.chrome,
        process.platform
      );
      callback({ requestHeaders });
    });

    // Persist cookies for ALL authenticated sites (Seznam Email, Alza, Google, GitHub, etc.)
    if (!isAnonymous) {
      ses.cookies.on('changed', () => {
        this.scheduleCookieFlush(1200);
      });
    }

    // 1. Native Chromium Network Ad + Tracker Blocker
    ses.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*'] }, (details, callback) => {
      const decision = evaluateNetworkBlock({
        requestUrl: details.url,
        resourceType: details.resourceType,
        referrerUrl: details.referrer,
        blockAds: this.privacy.blockAds !== false,
        blockTrackers: this.privacy.blockTrackers,
        adBlockMode: this.privacy.adBlockMode || 'standard',
        allowlist: this.privacy.adBlockAllowlist,
      });

      if (decision.blocked) {
        this.sendToUi('raven:privacy:tracker-blocked', {
          url: details.url,
          reason: decision.reason || 'tracker',
          isAnonymous,
        });
        callback({ cancel: true });
        return;
      }
      callback({});
    });

    // 2. Native Chromium Site Permission Enforcement
    ses.setPermissionRequestHandler((_webContents, permission, callback) => {
      if (permission === 'geolocation') {
        callback(this.privacy.permissions.location === 'allow');
        return;
      }
      if (permission === 'notifications') {
        callback(this.privacy.permissions.notifications === 'allow');
        return;
      }
      if (permission === 'media') {
        const allowMedia =
          this.privacy.permissions.camera === 'allow' ||
          this.privacy.permissions.microphone === 'allow';
        callback(allowMedia);
        return;
      }
      callback(false);
    });

    // 3. Native Windows Downloads Manager
    ses.on('will-download', (_event, item) => {
      const id = `dl-native-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const filename = item.getFilename();
      const savePath = path.join(app.getPath('downloads'), filename);
      item.setSavePath(savePath);
      this.downloadPathsById.set(id, savePath);

      const emitUpdate = (status: 'in_progress' | 'completed' | 'cancelled') => {
        this.sendToUi('raven:download:updated', {
          id,
          filename,
          url: item.getURL(),
          sizeBytes: item.getTotalBytes() || item.getReceivedBytes(),
          receivedBytes: item.getReceivedBytes(),
          status,
          startedAt: Date.now(),
          mimeType: item.getMimeType() || 'application/octet-stream',
          hasLocalFile: status === 'completed',
        });
      };

      emitUpdate('in_progress');
      item.on('updated', () => emitUpdate('in_progress'));
      item.once('done', (_doneEvent, state) => {
        emitUpdate(state === 'completed' ? 'completed' : 'cancelled');
      });
    });
  }

  private getOrCreateTabView(tabId: string, isAnonymous: boolean): ManagedTabView {
    const existing = this.tabs.get(tabId);
    if (existing) return existing;

    const partition = isAnonymous ? 'raven-anonymous' : 'persist:raven-main';
    const view = new WebContentsView({
      webPreferences: {
        partition,
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        webSecurity: true,
        spellcheck: true,
      },
    });

    const wc = view.webContents;
    wc.setUserAgent(this.cleanUserAgent);

    // Allow HTTPS OAuth / SSO sign-in popups in the same persistent session partition
    // so Seznam Email, Alza, Google, GitHub, etc. stay logged in across restarts.
    wc.setWindowOpenHandler(({ url, disposition }) => {
      if (!isAllowedNavigationUrl(url)) {
        return { action: 'deny' };
      }
      if (shouldAllowAuthPopup(url)) {
        return {
          action: 'allow',
          overrideBrowserWindowOptions: {
            width: 520,
            height: 680,
            autoHideMenuBar: true,
            title: 'Přihlášení — Raven',
            webPreferences: {
              partition,
              nodeIntegration: false,
              contextIsolation: true,
              sandbox: true,
              webSecurity: true,
            },
          },
        };
      }
      if (
        this.privacy.permissions.popups === 'block' &&
        disposition !== 'foreground-tab' &&
        disposition !== 'background-tab' &&
        disposition !== 'new-window'
      ) {
        return { action: 'deny' };
      }
      this.sendToUi('raven:tab:open-new', { url, isAnonymous });
      return { action: 'deny' };
    });

    // Inject cosmetic ad-hiding stylesheet + YouTube ad-pruning/auto-skip scriptlet when AdBlock is enabled
    const applyAdBlockInjections = () => {
      const currentUrl = wc.getURL();
      const shouldHideAds =
        this.privacy.blockAds !== false &&
        (this.privacy.adBlockMode || 'standard') !== 'off' &&
        !isHostAllowlisted(currentUrl, this.privacy.adBlockAllowlist);
      if (!shouldHideAds) return;
      wc.insertCSS(COSMETIC_AD_CSS).catch(() => {});
      if (isYouTubeUrl(currentUrl)) {
        wc.insertCSS(YOUTUBE_AD_CSS).catch(() => {});
        wc.executeJavaScript(YOUTUBE_AD_SKIP_SCRIPT, true).catch(() => {});
      }
    };

    wc.on('dom-ready', applyAdBlockInjections);
    wc.on('did-navigate-in-page', applyAdBlockInjections);

    const emitNavState = (url: string) => {
      if (!isAnonymous) {
        this.scheduleCookieFlush(700);
      }
      this.sendToUi('raven:tab:state', {
        tabId,
        url,
        title: wc.getTitle() || url,
        canGoBack: wc.navigationHistory.canGoBack(),
        canGoForward: wc.navigationHistory.canGoForward(),
        isLoading: wc.isLoading(),
      });
    };

    wc.on('did-start-loading', () => emitNavState(wc.getURL()));
    wc.on('did-stop-loading', () => emitNavState(wc.getURL()));
    wc.on('did-navigate', (_e, url) => emitNavState(url));
    wc.on('did-navigate-in-page', (_e, url) => emitNavState(url));
    wc.on('page-title-updated', (_e, title) => {
      this.sendToUi('raven:tab:title', { tabId, url: wc.getURL(), title });
    });

    const managed: ManagedTabView = { tabId, isAnonymous, view, lastUrl: '' };
    this.tabs.set(tabId, managed);
    return managed;
  }

  public showWebTab(tabId: string, url: string, isAnonymous: boolean) {
    if (!isAllowedNavigationUrl(url)) return;

    const managed = this.getOrCreateTabView(tabId, isAnonymous);

    if (this.activeTabId && this.activeTabId !== tabId) {
      const prev = this.tabs.get(this.activeTabId);
      if (prev) {
        this.mainWindow.contentView.removeChildView(prev.view);
      }
    }

    if (!this.isVisible || this.activeTabId !== tabId) {
      this.mainWindow.contentView.addChildView(managed.view);
    }

    this.activeTabId = tabId;
    this.isVisible = true;
    managed.view.setBounds(this.bounds);

    if (managed.lastUrl !== url && managed.view.webContents.getURL() !== url) {
      managed.lastUrl = url;
      managed.view.webContents.loadURL(url).catch(() => {});
    }
  }

  public hideActiveWebTab() {
    if (!this.activeTabId || !this.isVisible) return;
    const current = this.tabs.get(this.activeTabId);
    if (current) {
      this.mainWindow.contentView.removeChildView(current.view);
    }
    this.isVisible = false;
  }

  public setBounds(bounds: ViewportBounds) {
    this.bounds = {
      x: Math.max(0, Math.round(bounds.x)),
      y: Math.max(0, Math.round(bounds.y)),
      width: Math.max(0, Math.round(bounds.width)),
      height: Math.max(0, Math.round(bounds.height)),
    };
    if (this.isVisible && this.activeTabId) {
      const current = this.tabs.get(this.activeTabId);
      if (current) {
        current.view.setBounds(this.bounds);
      }
    }
  }

  public goBack(tabId: string): boolean {
    const tab = this.tabs.get(tabId);
    if (tab && tab.view.webContents.navigationHistory.canGoBack()) {
      tab.view.webContents.navigationHistory.goBack();
      return true;
    }
    return false;
  }

  public goForward(tabId: string): boolean {
    const tab = this.tabs.get(tabId);
    if (tab && tab.view.webContents.navigationHistory.canGoForward()) {
      tab.view.webContents.navigationHistory.goForward();
      return true;
    }
    return false;
  }

  public reload(tabId: string) {
    const tab = this.tabs.get(tabId);
    if (tab) {
      tab.view.webContents.reload();
    }
  }

  public closeTab(tabId: string) {
    const tab = this.tabs.get(tabId);
    if (!tab) return;
    if (this.activeTabId === tabId) {
      this.hideActiveWebTab();
      this.activeTabId = null;
    }
    tab.view.webContents.close();
    this.tabs.delete(tabId);

    if (tab.isAnonymous) {
      const anyAnonLeft = Array.from(this.tabs.values()).some((t) => t.isAnonymous);
      if (!anyAnonLeft) {
        session
          .fromPartition('raven-anonymous')
          .clearStorageData()
          .catch(() => {});
      }
    }
  }

  public async clearBrowsingData() {
    await Promise.allSettled([
      session.fromPartition('persist:raven-main').clearStorageData(),
      session.fromPartition('persist:raven-main').clearCache(),
      session.fromPartition('raven-anonymous').clearStorageData(),
    ]);
  }

  public showDownloadInFolder(downloadId: string): boolean {
    const savedPath = this.downloadPathsById.get(downloadId);
    if (!savedPath) return false;
    shell.showItemInFolder(savedPath);
    return true;
  }

  public async flushPersistentCookies() {
    if (this.cookieFlushTimer) {
      clearTimeout(this.cookieFlushTimer);
      this.cookieFlushTimer = null;
    }
    await session.fromPartition('persist:raven-main').cookies.flushStore().catch(() => {});
  }

  public destroyAll() {
    this.flushPersistentCookies().catch(() => {});
    for (const tabId of Array.from(this.tabs.keys())) {
      this.closeTab(tabId);
    }
  }
}
