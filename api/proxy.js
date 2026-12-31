// api/proxy.js — Vercel Serverless Function (v4, upload fallback chain)
export const config = {
  api: { bodyParser: false },
  runtime: 'nodejs',
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

const json = (res, data, status = 200) => {
  res.statusCode = status;
  Object.entries(corsHeaders).forEach(([k, v]) => res.setHeader(k, v));
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(data));
};

const SATRIAM_BASE = 'https://satriam.satriadeveloperz.workers.dev';
const SATRIAM_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36',
  'Accept-Language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7',
  'Content-Type': 'application/json',
  'Origin': 'https://satriam.satriadeveloperz.workers.dev',
  'Referer': 'https://satriam.satriadeveloperz.workers.dev/',
};

const IKYY_KEY_PRIMARY =
  process.env.IKYY_KEY_PRIMARY ||
  'pler-5660d097-6e0a-4743-b438-baeaf5769313-IkyyApis';
const IKYY_KEY_BACKUP =
  process.env.IKYY_KEY_BACKUP ||
  'memek-d32adf22-2321-4cda-9b30-dba4b6bffc1b-IkyyApis';

// ===== UPLOAD FALLBACK CHAIN =====
async function uploadToCdn(buffer, filename, mimeType) {
  const endpoints = [
    async () => {
      const fd = new FormData();
      fd.append('file', new Blob([buffer], { type: mimeType }), filename);
      const r = await fetch('https://cdn.ikyyzyyrestapi.my.id/s/upload', {
        method: 'POST', body: fd,
      });
      if (!r.ok) throw new Error('CDN1 ' + r.status);
      const text = await r.text();
      try {
        const d = JSON.parse(text);
        return d?.url || d?.data?.url || d?.result?.url || d?.data?.data?.url || '';
      } catch { throw new Error('CDN1 non-JSON'); }
    },
    async () => {
      const fd = new FormData();
      fd.append('reqtype', 'fileupload');
      fd.append('fileToUpload', new Blob([buffer], { type: mimeType }), filename);
      const r = await fetch('https://catbox.moe/user/api.php', {
        method: 'POST', body: fd,
      });
      if (!r.ok) throw new Error('Catbox ' + r.status);
      const text = (await r.text()).trim();
      if (text.startsWith('http')) return text;
      throw new Error('Catbox non-URL');
    },
    async () => {
      const fd = new FormData();
      fd.append('file', new Blob([buffer], { type: mimeType }), filename);
      const r = await fetch('https://tmpfiles.org/api/v1/upload', {
        method: 'POST', body: fd,
      });
      if (!r.ok) throw new Error('Tmpfiles ' + r.status);
      const d = await r.json();
      const u = d?.data?.url || '';
      if (!u) throw new Error('Tmpfiles no URL');
      return u.replace('tmpfiles.org/', 'tmpfiles.org/dl/');
    },
  ];

  let lastError = null;
  for (const fn of endpoints) {
    try {
      const url = await fn();
      if (url && url.startsWith('http')) return { url, source: fn.name || 'cdn' };
    } catch (e) { lastError = e.message; }
  }
  throw new Error('Semua CDN gagal: ' + lastError);
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    Object.entries(corsHeaders).forEach(([k, v]) => res.setHeader(k, v));
    return res.status(200).end('ok');
  }

  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const parts = url.pathname.split('/').filter(Boolean);
    const tool = parts[parts.length - 1];

    const target = url.searchParams.get('url') || '';
    const query = url.searchParams.get('query') || '';
    const apikey = url.searchParams.get('apikey') || 'kyzz';
    const ver = (url.searchParams.get('ver') || 'v1').toLowerCase();

    // ===== PING =====
    if (tool === 'ping') return json(res, { status: true, message: 'venzy-proxy alive' });

    // ===== ENV CHECK =====
    if (tool === 'env-check') {
      return json(res, {
        status: true,
        primary_loaded: !!process.env.IKYY_KEY_PRIMARY,
        backup_loaded: !!process.env.IKYY_KEY_BACKUP,
        primary_source: process.env.IKYY_KEY_PRIMARY ? 'env' : 'hardcoded-fallback',
        backup_source: process.env.IKYY_KEY_BACKUP ? 'env' : 'hardcoded-fallback',
      });
    }

    // ===== 1. YT SHORTS =====
    if (tool === 'yt-shorts') {
      if (!target) return json(res, { status: false, message: 'url required' }, 400);
      const r = await fetch(`https://api.ikyyxd.my.id/download/yt-shorts?url=${encodeURIComponent(target)}`);
      return json(res, await r.json());
    }

    // ===== 2. CAPCUT =====
    if (tool === 'capcut') {
      if (!target) return json(res, { status: false, message: 'url required' }, 400);
      const r = await fetch(`https://api.ikyyxd.my.id/download/capcut?url=${encodeURIComponent(target)}`);
      return json(res, await r.json());
    }

    // ===== 3. SNACKVIDEO =====
    if (tool === 'snackvideo') {
      if (!target) return json(res, { status: false, message: 'url required' }, 400);
      const r = await fetch(`https://api.siputzx.my.id/api/d/snackvideo?url=${encodeURIComponent(target)}`);
      return json(res, await r.json());
    }

    // ===== 4. PINTEREST SEARCH =====
    if (tool === 'pinterest') {
      if (!query) return json(res, { status: false, message: 'query required' }, 400);
      const r = await fetch(`https://api.siputzx.my.id/api/s/pinterest?query=${encodeURIComponent(query)}&type=image`);
      return json(res, await r.json());
    }

    // ===== 5. TIKTOK MULTI VERSI =====
    if (tool === 'tiktok') {
      if (!target) return json(res, { status: false, message: 'url required' }, 400);

      if (ver === 'v1') {
        const r = await fetch(`https://api.ikyyxd.my.id/download/tiktok?apikey=${apikey}&query=${encodeURIComponent(target)}`);
        return json(res, await r.json());
      }
      if (ver === 'v2') {
        const r = await fetch(`https://api.ikyyxd.my.id/download/tiktokv2?url=${encodeURIComponent(target)}`);
        return json(res, await r.json());
      }
      if (ver === 'v3') {
        const r = await fetch(`https://www.tikwm.com/api/?url=${encodeURIComponent(target)}`);
        return json(res, await r.json());
      }
      if (ver === 'v4') {
        const r = await fetch(`https://tikdown.ikyzxz.my.id/api/v1?url=${encodeURIComponent(target)}`);
        return json(res, await r.json());
      }
      if (ver === 'v5') {
        const r = await fetch(`https://api.ikyyxd.my.id/download/tiktokv3?url=${encodeURIComponent(target)}`);
        return json(res, await r.json());
      }
      if (ver === 'v6') {
        const r = await fetch(`https://api.ikyyxd.my.id/download/tiktokv4?url=${encodeURIComponent(target)}`);
        return json(res, await r.json());
      }
      return json(res, { status: false, message: 'versi tidak dikenal' }, 400);
    }

    // ===== 6. TWITTER / X =====
    if (tool === 'twitter') {
      if (!target) return json(res, { status: false, message: 'url required' }, 400);
      const htmlRes = await fetch(target, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
        redirect: 'follow',
      });
      const html = await htmlRes.text();
      const result = {
        status: true, id: null, text: null,
        author: { name: null, screen_name: null },
        stats: { likes: null, retweets: null, replies: null },
        media: { type: null, duration_ms: null, thumbnail: null, variants: [] },
      };
      const idMatch = target.match(/status\/(\d+)/);
      if (idMatch) result.id = idMatch[1];
      const textMatch = html.match(/full_text\\?":\s*\\?"([^"\\]+)/);
      if (textMatch) {
        result.text = textMatch[1]
          .replace(/\\u([0-9a-fA-F]{4})/g, (_, c) => String.fromCharCode(parseInt(c, 16)))
          .replace(/\\n/g, '\n');
      }
      const screenMatch = html.match(/screen_name\\?":\s*\\?"([^"\\]+)/);
      if (screenMatch) result.author.screen_name = screenMatch[1];
      const titleMatch = html.match(/<title>([^<]+)<\/title>/);
      if (titleMatch) {
        const t = titleMatch[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&');
        const nameMatch = t.match(/^(.+?) on X:/) || t.match(/^(.+?) \(@/);
        if (nameMatch) result.author.name = nameMatch[1].trim();
      }
      const durMatch = html.match(/duration_millis\\?":\s*\\?"?(\d+)/);
      if (durMatch) { result.media.duration_ms = parseInt(durMatch[1], 10); result.media.type = 'video'; }
      const likes = html.match(/favorite_count\\?":\s*\\?"?(\d+)/);
      if (likes) result.stats.likes = parseInt(likes[1], 10);
      const rts = html.match(/retweet_count\\?":\s*\\?"?(\d+)/);
      if (rts) result.stats.retweets = parseInt(rts[1], 10);
      const replies = html.match(/reply_count\\?":\s*\\?"?(\d+)/);
      if (replies) result.stats.replies = parseInt(replies[1], 10);
      const thumbMatch = html.match(/https:\/\/pbs\.twimg\.com\/amplify_video_thumb\/\d+\/img\/[^"'\\\s?]+\.jpg/);
      if (thumbMatch) result.media.thumbnail = thumbMatch[0];
      else {
        const ogImg = html.match(/property="og:image" content="([^"]+)"/);
        if (ogImg) result.media.thumbnail = ogImg[1].replace(/&amp;/g, '&');
      }
      const mp4s = [...html.matchAll(/https:\/\/video\.twimg\.com\/amplify_video\/\d+\/vid\/avc1\/(\d+x\d+)\/[^"'\\\s]+/g)];
      const seen = new Set();
      for (const m of mp4s) {
        const u = m[0];
        if (seen.has(u)) continue;
        seen.add(u);
        const [w, h] = m[1].split('x').map(Number);
        result.media.variants.push({ content_type: 'video/mp4', width: w, height: h, url: u });
      }
      result.media.variants.sort((a, b) => (b.width * b.height) - (a.width * a.height));
      const hls = html.match(/https:\/\/video\.twimg\.com\/amplify_video\/\d+\/pl\/[^"'\\\s]+/);
      if (hls) result.media.variants.push({ content_type: 'application/x-mpegURL', width: null, height: null, url: hls[0] });
      if (result.media.variants.length && !result.media.type) result.media.type = 'video';
      if (Object.values(result.stats).every((v) => v === null)) delete result.stats;
      return json(res, result);
    }

    // ===== 7. SPOTIFY SEARCH =====
    if (tool === 'spotify-search') {
      if (!query) return json(res, { status: false, message: 'query required' }, 400);
      const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&limit=10`);
      const data = await r.json();
      const list = (data.results || []).map((x) => ({
        title: x.trackName,
        artist: x.artistName,
        album: x.collectionName,
        cover: x.artworkUrl100 ? x.artworkUrl100.replace('100x100', '300x300') : null,
        previewUrl: x.previewUrl || null,
        trackId: x.trackId,
      }));
      return json(res, { status: true, results: list });
    }

    // ===== 8. SPOTIFY DOWNLOAD =====
    if (tool === 'spotify-download') {
      const title = url.searchParams.get('title') || '';
      const artist = url.searchParams.get('artist') || '';
      if (!title) return json(res, { status: false, message: 'title required' }, 400);
      const headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'Origin': 'https://spotifydown.net',
        'Referer': 'https://spotifydown.net/',
        'Content-Type': 'application/json',
      };
      const idRes = await fetch('https://spotifydown.net/api/get-id/', {
        method: 'POST', headers, body: JSON.stringify({ title, artist }),
      });
      const idData = await idRes.json();
      if (!idData?.success || !idData?.videoId) {
        return json(res, { status: false, message: idData?.error || 'Gagal menemukan videoId' });
      }
      const fullName = `${artist} - ${title}`;
      const dlRes = await fetch('https://spotifydown.net/api/download/', {
        method: 'POST', headers,
        body: JSON.stringify({
          videoId: idData.videoId,
          candidateIds: Array.isArray(idData.candidateIds) ? idData.candidateIds : [],
          format: 'mp3', title: fullName,
        }),
      });
      const dlData = await dlRes.json();
      const downloadUrl = dlData?.downloadUrl || dlData?.mediaUrl || dlData?.url;
      if (!downloadUrl) return json(res, { status: false, message: dlData?.error || 'Gagal dapat link download' });
      const proxyUrl = `https://spotifydown.net/download.php?url=${encodeURIComponent(downloadUrl)}&name=${encodeURIComponent(fullName)}`;
      return json(res, {
        status: true,
        result: {
          title, artist,
          filename: dlData.filename || `${fullName}.mp3`,
          downloadUrl, proxyDownloadUrl: proxyUrl,
        },
      });
    }

    // ===== 9. JADI HITAM =====
    if (tool === 'jadihitam') {
      if (!target) return json(res, { status: false, message: 'url required' }, 400);
      const r = await fetch(`https://api.ikyyxd.my.id/edit/jadihitam?url=${encodeURIComponent(target)}`);
      return json(res, await r.json());
    }

    // ===== 10. UPLOAD GAMBAR KE CDN (v4, fallback chain) =====
    if (tool === 'upload') {
      if (req.method !== 'POST') return json(res, { status: false, message: 'POST only' }, 405);

      try {
        const contentType = req.headers['content-type'] || '';
        if (!contentType.includes('multipart/form-data')) {
          return json(res, { status: false, message: 'Content-Type harus multipart/form-data' }, 400);
        }

        const chunks = [];
        for await (const c of req) chunks.push(c);
        const buffer = Buffer.concat(chunks);

        if (buffer.length === 0) {
          return json(res, { status: false, message: 'Empty body' }, 400);
        }

        let formData;
        try {
          formData = await new Response(buffer, { headers: { 'content-type': contentType } }).formData();
        } catch (parseErr) {
          return json(res, { status: false, message: 'multipart parse error: ' + parseErr.message }, 400);
        }

        const file = formData.get('file') || formData.get('image');
        if (!file || typeof file === 'string') {
          return json(res, { status: false, message: 'field file/image tidak ada', keys: [...formData.keys()] }, 400);
        }

        const arrayBuffer = await file.arrayBuffer();
        const mimeType = file.type || 'image/jpeg';
        const filename = file.name || 'image.jpg';

        const uploadResult = await uploadToCdn(Buffer.from(arrayBuffer), filename, mimeType);

        return json(res, {
          status: true,
          url: uploadResult.url,
          source: uploadResult.source,
        });
      } catch (err) {
        return json(res, { status: false, message: 'upload error: ' + err.message }, 500);
      }
    }

    // ===== 11. AMPV3 SEND =====
    if (tool === 'ampv3-send') {
      if (req.method !== 'POST') return json(res, { status: false, message: 'POST only' }, 405);
      const chunks = [];
      for await (const c of req) chunks.push(c);
      let body = {};
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch {}
      const email = body.email || url.searchParams.get('email') || '';
      if (!email || !email.includes('@')) return json(res, { status: false, message: 'email valid required' }, 400);
      const r = await fetch(`${SATRIAM_BASE}/api/satriam/send-link`, {
        method: 'POST', headers: SATRIAM_HEADERS, body: JSON.stringify({ email }),
      });
      return json(res, await r.json());
    }

    // ===== 12. AMPV3 VERIFY =====
    if (tool === 'ampv3-verify') {
      if (req.method !== 'POST') return json(res, { status: false, message: 'POST only' }, 405);
      const chunks = [];
      for await (const c of req) chunks.push(c);
      let body = {};
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch {}
      const email = body.email || '';
      const magicLink = body.magicLink || '';
      if (!email || !magicLink || !magicLink.startsWith('http')) {
        return json(res, { status: false, message: 'email & magicLink valid required' }, 400);
      }
      const r = await fetch(`${SATRIAM_BASE}/api/satriam/verify-link`, {
        method: 'POST', headers: SATRIAM_HEADERS, body: JSON.stringify({ email, magicLink }),
      });
      return json(res, await r.json());
    }

    // ===== 13. REMOVE CLOTHES V2 =====
    if (tool === 'remove-clothesv2') {
      if (!target || !target.startsWith('http')) {
        return json(res, { status: false, message: 'url valid required' }, 400);
      }
      const keys = [
        { label: 'primary', value: IKYY_KEY_PRIMARY },
        { label: 'backup', value: IKYY_KEY_BACKUP },
      ];
      let lastErr = null;
      for (const k of keys) {
        try {
          const r = await fetch(
            `https://api.ikyyxd.my.id/edit/remove-clothesv2?url=${encodeURIComponent(target)}&key=${encodeURIComponent(k.value)}`
          );
          const text = await r.text();
          let data;
          try { data = JSON.parse(text); } catch { data = { status: false, raw: text.slice(0, 300) }; }
          if (data && data.status === true) {
            return json(res, {
              status: true,
              creator: data.creator || 'IkyyOfficial',
              runtime: data.runtime,
              remaining_limit: data.remaining_limit,
              result: data.result,
              key_used: k.label,
            });
          }
          lastErr = data;
          if (data && data.remaining_limit === 0) continue;
        } catch (e) { lastErr = { status: false, message: e.message }; }
      }
      return json(res, lastErr || { status: false, message: 'semua key gagal' }, 502);
    }

    return json(res, { status: false, message: `tool '${tool}' tidak dikenal` }, 404);
  } catch (err) {
    return json(res, { status: false, message: err.message || 'internal error' }, 500);
  }
}
