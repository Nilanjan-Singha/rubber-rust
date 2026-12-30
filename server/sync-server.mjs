import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TOKENS_FILE = path.join(__dirname, '.sync-tokens.json');
const PORT = Number(process.env.SYNC_PORT || 8787);

function loadState() {
  try {
    if (fs.existsSync(TOKENS_FILE)) {
      return JSON.parse(fs.readFileSync(TOKENS_FILE, 'utf8'));
    }
  } catch {
    // ignore corrupt state
  }
  return {
    config: {
      gdrive: {
        clientId: process.env.GOOGLE_CLIENT_ID || '',
        clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
        redirectUri: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5173/api/sync/gdrive/callback',
      },
      onedrive: {
        clientId: process.env.ONEDRIVE_CLIENT_ID || '',
        clientSecret: process.env.ONEDRIVE_CLIENT_SECRET || '',
        redirectUri: process.env.ONEDRIVE_REDIRECT_URI || 'http://localhost:5173/api/sync/onedrive/callback',
      },
    },
    tokens: {
      gdrive: null,
      onedrive: null,
    },
  };
}

function saveState(state) {
  fs.writeFileSync(TOKENS_FILE, JSON.stringify(state, null, 2), 'utf8');
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 25 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

function sendPopupResult(res, provider, email, errorMsg) {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  const payload = JSON.stringify({
    type: 'rubber-sync-auth',
    provider,
    email: email || '',
    error: errorMsg || '',
  });
  res.end(`<!doctype html><html><body style="font-family:sans-serif;padding:24px;">
<p>${errorMsg ? `Error: ${errorMsg}` : `Connected ${provider} (${email}). You can close this window.`}</p>
<script>
  if (window.opener) {
    window.opener.postMessage(${payload}, '*');
  }
  setTimeout(() => window.close(), 350);
</script>
</body></html>`);
}

async function getValidGoogleToken(state) {
  const tok = state.tokens.gdrive;
  if (!tok) throw new Error('Google Drive is not connected');
  if (tok.expiresAt && Date.now() < tok.expiresAt - 60_000) {
    return tok.accessToken;
  }
  if (!tok.refreshToken) return tok.accessToken;
  const cfg = state.config.gdrive;
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      refresh_token: tok.refreshToken,
      grant_type: 'refresh_token',
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || 'Failed to refresh Google token');
  tok.accessToken = data.access_token;
  tok.expiresAt = Date.now() + (data.expires_in || 3600) * 1000;
  saveState(state);
  return tok.accessToken;
}

async function getValidOneDriveToken(state) {
  const tok = state.tokens.onedrive;
  if (!tok) throw new Error('OneDrive is not connected');
  if (tok.expiresAt && Date.now() < tok.expiresAt - 60_000) {
    return tok.accessToken;
  }
  if (!tok.refreshToken) return tok.accessToken;
  const cfg = state.config.onedrive;
  const res = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      refresh_token: tok.refreshToken,
      grant_type: 'refresh_token',
      scope: 'Files.ReadWrite.AppFolder User.Read offline_access',
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || 'Failed to refresh OneDrive token');
  tok.accessToken = data.access_token;
  if (data.refresh_token) tok.refreshToken = data.refresh_token;
  tok.expiresAt = Date.now() + (data.expires_in || 3600) * 1000;
  saveState(state);
  return tok.accessToken;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  const state = loadState();

  try {
    // ── Status ──
    if (req.method === 'GET' && url.pathname === '/api/sync/status') {
      if (state.tokens.gdrive?.accessToken && !state.tokens.gdrive.picture) {
        try {
          const accessToken = await getValidGoogleToken(state);
          const uRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (uRes.ok) {
            const uData = await uRes.json();
            state.tokens.gdrive.name = uData.name || state.tokens.gdrive.name || '';
            state.tokens.gdrive.picture = uData.picture || '';
            saveState(state);
          }
        } catch {
          // ignore backfill errors
        }
      }
      return sendJson(res, 200, {
        gdrive: {
          configured: Boolean(state.config.gdrive.clientId && state.config.gdrive.clientSecret),
          connected: Boolean(state.tokens.gdrive?.accessToken),
          email: state.tokens.gdrive?.email || '',
          name: state.tokens.gdrive?.name || '',
          picture: state.tokens.gdrive?.picture || '',
          lastSynced: state.tokens.gdrive?.lastSynced || '',
          redirectUri: state.config.gdrive.redirectUri,
        },
        onedrive: {
          configured: Boolean(state.config.onedrive.clientId && state.config.onedrive.clientSecret),
          connected: Boolean(state.tokens.onedrive?.accessToken),
          email: state.tokens.onedrive?.email || '',
          lastSynced: state.tokens.onedrive?.lastSynced || '',
          redirectUri: state.config.onedrive.redirectUri,
        },
      });
    }

    // ── Save OAuth Client Credentials ──
    if (req.method === 'POST' && url.pathname === '/api/sync/config') {
      const body = await readJsonBody(req);
      const provider = body.provider === 'onedrive' ? 'onedrive' : 'gdrive';
      state.config[provider] = {
        ...state.config[provider],
        clientId: String(body.clientId || '').trim(),
        clientSecret: String(body.clientSecret || '').trim(),
        ...(body.redirectUri ? { redirectUri: String(body.redirectUri).trim() } : {}),
      };
      saveState(state);
      return sendJson(res, 200, { ok: true });
    }

    // ── Google Drive OAuth Start ──
    if (req.method === 'GET' && url.pathname === '/api/sync/gdrive/auth') {
      const cfg = state.config.gdrive;
      if (!cfg.clientId || !cfg.clientSecret) {
        return sendPopupResult(res, 'gdrive', '', 'Missing Google Client ID or Client Secret.');
      }
      const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      authUrl.searchParams.set('client_id', cfg.clientId);
      authUrl.searchParams.set('redirect_uri', cfg.redirectUri);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set(
        'scope',
        'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile'
      );
      authUrl.searchParams.set('access_type', 'offline');
      authUrl.searchParams.set('prompt', 'consent');
      res.writeHead(302, { Location: authUrl.toString() });
      return res.end();
    }

    // ── Google Drive OAuth Callback ──
    if (req.method === 'GET' && url.pathname === '/api/sync/gdrive/callback') {
      const code = url.searchParams.get('code');
      if (!code) {
        return sendPopupResult(res, 'gdrive', '', url.searchParams.get('error') || 'No auth code');
      }
      const cfg = state.config.gdrive;
      const tokRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          redirect_uri: cfg.redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      const tokData = await tokRes.json();
      if (!tokRes.ok) {
        return sendPopupResult(res, 'gdrive', '', tokData.error_description || 'Token exchange failed');
      }
      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokData.access_token}` },
      });
      const userData = await userRes.json();
      state.tokens.gdrive = {
        accessToken: tokData.access_token,
        refreshToken: tokData.refresh_token || state.tokens.gdrive?.refreshToken || '',
        expiresAt: Date.now() + (tokData.expires_in || 3600) * 1000,
        email: userData.email || 'Google Account',
        name: userData.name || '',
        picture: userData.picture || '',
        lastSynced: '',
      };
      saveState(state);
      return sendPopupResult(res, 'gdrive', state.tokens.gdrive.email);
    }

    // ── Google Drive Push Backup (visible "Rubber" folder in My Drive) ──
    if (req.method === 'POST' && url.pathname === '/api/sync/gdrive/push') {
      const body = await readJsonBody(req);
      const accessToken = await getValidGoogleToken(state);

      // 1. Find or create visible "Rubber" folder in My Drive
      const folderQuery = encodeURIComponent(
        "name='Rubber' and mimeType='application/vnd.google-apps.folder' and trashed=false"
      );
      const folderSearchRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${folderQuery}&fields=files(id,name)`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const folderSearchData = await folderSearchRes.json();
      if (!folderSearchRes.ok) {
        const errText = JSON.stringify(folderSearchData);
        if (folderSearchRes.status === 403 && errText.includes('insufficientScopes')) {
          state.tokens.gdrive = null;
          saveState(state);
          return sendJson(res, 403, {
            error: 'Drive scope updated — please click Connect once to re-authorize Google Drive.',
          });
        }
        return sendJson(res, folderSearchRes.status, { error: errText });
      }
      let folderId = folderSearchData.files?.[0]?.id;
      if (!folderId) {
        const createFolderRes = await fetch('https://www.googleapis.com/drive/v3/files', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            name: 'Rubber',
            mimeType: 'application/vnd.google-apps.folder',
          }),
        });
        const createdFolder = await createFolderRes.json();
        if (!createFolderRes.ok) {
          return sendJson(res, createFolderRes.status, { error: JSON.stringify(createdFolder) });
        }
        folderId = createdFolder.id;
      }

      const upsertDriveJson = async (fileName, jsonObj) => {
        const q = encodeURIComponent(
          `name='${fileName.replace(/'/g, "\\'")}' and '${folderId}' in parents and trashed=false`
        );
        const sRes = await fetch(
          `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        );
        const sData = await sRes.json();
        const existingId = sData.files?.[0]?.id;

        const boundary = `rubber_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
        const metadata = existingId
          ? { name: fileName }
          : { name: fileName, parents: [folderId] };
        const multipartBody =
          `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
          `--${boundary}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(jsonObj, null, 2)}\r\n--${boundary}--`;

        const uploadUrl = existingId
          ? `https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=multipart`
          : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
        const upRes = await fetch(uploadUrl, {
          method: existingId ? 'PATCH' : 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': `multipart/related; boundary=${boundary}`,
          },
          body: multipartBody,
        });
        if (!upRes.ok) {
          throw new Error(await upRes.text());
        }
      };

      // 2. Upload full vault backup + individual document files inside "Rubber"
      await upsertDriveJson('rubber-backup.json', body.vault);
      const filesList = Array.isArray(body.vault?.files) ? body.vault.files : [];
      for (const doc of filesList) {
        const safeName = `${String(doc.title || 'Untitled').replace(/[\\/:*?"<>|]/g, '_').slice(0, 60)}.rubber.json`;
        await upsertDriveJson(safeName, doc);
      }

      state.tokens.gdrive.lastSynced = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      saveState(state);
      return sendJson(res, 200, { ok: true, lastSynced: state.tokens.gdrive.lastSynced, folderId });
    }

    // ── Google Drive Pull Backup ──
    if (req.method === 'GET' && url.pathname === '/api/sync/gdrive/pull') {
      const accessToken = await getValidGoogleToken(state);
      const folderQuery = encodeURIComponent(
        "name='Rubber' and mimeType='application/vnd.google-apps.folder' and trashed=false"
      );
      const folderRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${folderQuery}&fields=files(id)`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const folderData = await folderRes.json();
      if (!folderRes.ok) {
        const errText = JSON.stringify(folderData);
        if (folderRes.status === 403 && errText.includes('insufficientScopes')) {
          state.tokens.gdrive = null;
          saveState(state);
          return sendJson(res, 403, {
            error: 'Drive scope updated — please click Connect once to re-authorize Google Drive.',
          });
        }
        return sendJson(res, folderRes.status, { error: errText });
      }
      const folderId = folderData.files?.[0]?.id;
      if (!folderId) {
        return sendJson(res, 404, { error: 'No "Rubber" folder found in Google Drive yet.' });
      }
      const q = encodeURIComponent(`name='rubber-backup.json' and '${folderId}' in parents and trashed=false`);
      const searchRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const searchData = await searchRes.json();
      const fileId = searchData.files?.[0]?.id;
      if (!fileId) {
        return sendJson(res, 404, { error: 'No rubber-backup.json found in "Rubber" folder yet.' });
      }
      const fileRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      const vault = await fileRes.json();
      return sendJson(res, 200, { vault });
    }

    // ── OneDrive OAuth Start ──
    if (req.method === 'GET' && url.pathname === '/api/sync/onedrive/auth') {
      const cfg = state.config.onedrive;
      if (!cfg.clientId || !cfg.clientSecret) {
        return sendPopupResult(res, 'onedrive', '', 'Missing OneDrive Client ID or Client Secret.');
      }
      const authUrl = new URL('https://login.microsoftonline.com/common/oauth2/v2.0/authorize');
      authUrl.searchParams.set('client_id', cfg.clientId);
      authUrl.searchParams.set('redirect_uri', cfg.redirectUri);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', 'Files.ReadWrite.AppFolder User.Read offline_access');
      res.writeHead(302, { Location: authUrl.toString() });
      return res.end();
    }

    // ── OneDrive OAuth Callback ──
    if (req.method === 'GET' && url.pathname === '/api/sync/onedrive/callback') {
      const code = url.searchParams.get('code');
      if (!code) {
        return sendPopupResult(res, 'onedrive', '', url.searchParams.get('error') || 'No auth code');
      }
      const cfg = state.config.onedrive;
      const tokRes = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: cfg.clientId,
          client_secret: cfg.clientSecret,
          redirect_uri: cfg.redirectUri,
          grant_type: 'authorization_code',
          scope: 'Files.ReadWrite.AppFolder User.Read offline_access',
        }),
      });
      const tokData = await tokRes.json();
      if (!tokRes.ok) {
        return sendPopupResult(res, 'onedrive', '', tokData.error_description || 'Token exchange failed');
      }
      const meRes = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: { Authorization: `Bearer ${tokData.access_token}` },
      });
      const meData = await meRes.json();
      state.tokens.onedrive = {
        accessToken: tokData.access_token,
        refreshToken: tokData.refresh_token || '',
        expiresAt: Date.now() + (tokData.expires_in || 3600) * 1000,
        email: meData.mail || meData.userPrincipalName || 'Microsoft Account',
        lastSynced: '',
      };
      saveState(state);
      return sendPopupResult(res, 'onedrive', state.tokens.onedrive.email);
    }

    // ── OneDrive Push Backup ──
    if (req.method === 'POST' && url.pathname === '/api/sync/onedrive/push') {
      const body = await readJsonBody(req);
      const accessToken = await getValidOneDriveToken(state);
      const upRes = await fetch(
        'https://graph.microsoft.com/v1.0/me/drive/special/approot:/rubber-backup.json:/content',
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body.vault),
        }
      );
      if (!upRes.ok) {
        const err = await upRes.text();
        return sendJson(res, upRes.status, { error: err });
      }
      state.tokens.onedrive.lastSynced = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      saveState(state);
      return sendJson(res, 200, { ok: true, lastSynced: state.tokens.onedrive.lastSynced });
    }

    // ── OneDrive Pull Backup ──
    if (req.method === 'GET' && url.pathname === '/api/sync/onedrive/pull') {
      const accessToken = await getValidOneDriveToken(state);
      const fileRes = await fetch(
        'https://graph.microsoft.com/v1.0/me/drive/special/approot:/rubber-backup.json:/content',
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      if (!fileRes.ok) {
        return sendJson(res, 404, { error: 'No Rubber backup found in OneDrive yet.' });
      }
      const vault = await fileRes.json();
      return sendJson(res, 200, { vault });
    }

    // ── Disconnect ──
    if (req.method === 'POST' && url.pathname === '/api/sync/disconnect') {
      const body = await readJsonBody(req);
      const provider = body.provider === 'onedrive' ? 'onedrive' : 'gdrive';
      state.tokens[provider] = null;
      saveState(state);
      return sendJson(res, 200, { ok: true });
    }

    sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    sendJson(res, 500, { error: err instanceof Error ? err.message : 'Server error' });
  }
});

server.listen(PORT, () => {
  console.log(`Rubber sync server listening on http://localhost:${PORT}`);
});
