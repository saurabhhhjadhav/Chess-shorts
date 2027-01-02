"""Upload a finished video to Google Drive, into the folder Zapier watches.

Uses your own Google account through an OAuth refresh token (scope drive.file: this app can only see files and
folders it created itself). Secrets: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN.
Folder: DRIVE_FOLDER_NAME (default "Chess Shorts - Ready to post"); created on the first run if missing.
"""
import os
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

SCOPES = ['https://www.googleapis.com/auth/drive.file']


def service():
    creds = Credentials(None, refresh_token=os.environ['GOOGLE_REFRESH_TOKEN'], token_uri='https://oauth2.googleapis.com/token',
                        client_id=os.environ['GOOGLE_CLIENT_ID'], client_secret=os.environ['GOOGLE_CLIENT_SECRET'], scopes=SCOPES)
    return build('drive', 'v3', credentials=creds, cache_discovery=False)


def folder_id(svc, name):
    q = f"mimeType='application/vnd.google-apps.folder' and name='{name}' and trashed=false"
    hits = svc.files().list(q=q, fields='files(id)', pageSize=1).execute(num_retries=5).get('files', [])
    if hits: return hits[0]['id']
    return svc.files().create(body={'name': name, 'mimeType': 'application/vnd.google-apps.folder'}, fields='id').execute(num_retries=5)['id']


PROP_LIMIT = 124      # Drive: a custom property's key + value may be at most 124 bytes (UTF-8), not characters
YT_TITLE_CHARS = 100  # YouTube: a title may be at most 100 characters, without < or >


def cut_bytes(s, max_bytes):
    """Shorten s to at most max_bytes of UTF-8 without splitting a character (Hindi letters are 3 bytes, emoji 4)."""
    b = (s or '').encode('utf-8')
    if len(b) <= max_bytes: return s or ''
    return b[:max_bytes].decode('utf-8', 'ignore').rstrip()


def prop(key, value):
    return cut_bytes(value, PROP_LIMIT - len(key.encode('utf-8')))


def yt_title(s):
    s = ' '.join((s or '').replace('<', '').replace('>', '').replace('/', '-').split())
    return s if len(s) <= YT_TITLE_CHARS else s[:YT_TITLE_CHARS - 1].rstrip() + '…'


def upload(path, fallback_name, title, description, tags):
    svc = service()
    fid = folder_id(svc, os.environ.get('DRIVE_FOLDER_NAME', 'Chess Shorts - Ready to post'))
    name = yt_title(title or fallback_name)
    if name.lower().endswith('.mp4'): name = name[:-4]   # file name = YouTube title (no extension)
    body = {'name': name, 'parents': [fid], 'description': description,
            'properties': {'yt_title': prop('yt_title', name), 'tags': prop('tags', ','.join(tags))}}
    f = svc.files().create(body=body, media_body=MediaFileUpload(str(path), mimetype='video/mp4', resumable=True), fields='id,webViewLink').execute(num_retries=5)
    return f['webViewLink']


def upload_thumbnail(path, name):
    """Thumbnails go to their OWN folder so the posting Zaps never see them."""
    svc = service()
    fid = folder_id(svc, os.environ.get('DRIVE_THUMB_FOLDER_NAME', 'Chess Shorts - Thumbnails'))
    f = svc.files().create(body={'name': name, 'parents': [fid]}, media_body=MediaFileUpload(str(path), mimetype='image/jpeg'), fields='webViewLink').execute(num_retries=5)
    return f['webViewLink']


# ---------- folders inside the main folder: Instagram / <month>, YouTube / Shorts / <month>, YouTube / Full videos / <month> ----------
def ensure(path, svc=None):
    """The id of a folder inside the main one, creating every missing level. This app must create them itself:
    with the drive.file permission it cannot see folders made by hand."""
    svc = svc or service(); pid = folder_id(svc, os.environ.get('DRIVE_FOLDER_NAME', 'Chess Shorts - Ready to post'))
    for name in path:
        q = f"mimeType='application/vnd.google-apps.folder' and name='{name}' and '{pid}' in parents and trashed=false"
        hits = svc.files().list(q=q, fields='files(id)', pageSize=1).execute(num_retries=5).get('files', [])
        pid = hits[0]['id'] if hits else svc.files().create(body={'name': name, 'parents': [pid], 'mimeType': 'application/vnd.google-apps.folder'}, fields='id').execute(num_retries=5)['id']
    return pid


def rename_child(path, old, new):
    """Rename a folder inside path, unless the new name is already there. Its files stay in it."""
    svc = service(); pid = ensure(path, svc)
    find = lambda n: svc.files().list(q=f"mimeType='application/vnd.google-apps.folder' and name='{n}' and '{pid}' in parents and trashed=false", fields='files(id)', pageSize=1).execute(num_retries=5).get('files', [])
    hit = find(old)
    if hit and not find(new): svc.files().update(fileId=hit[0]['id'], body={'name': new}).execute(num_retries=5); print('renamed', old, '->', new)


def rename_files(path, old, new):
    """Rename old.mp4, old.json and old.jpg in a folder."""
    svc = service(); pid = ensure(path, svc); new = yt_title(new)
    for f in svc.files().list(q=f"'{pid}' in parents and trashed=false", fields='files(id,name)', pageSize=100).execute(num_retries=5).get('files', []):
        stem, dot, ext = f['name'].rpartition('.')
        if stem == old: svc.files().update(fileId=f['id'], body={'name': new + '.' + ext}).execute(num_retries=5); print('renamed', f['name'])


def upload_set(path, video, meta, thumb=None):
    """Video + words + thumbnail under one name, the way AutoReel Hub reads them. The video goes last, so the others are there when it is seen."""
    import json
    from googleapiclient.http import MediaInMemoryUpload
    svc = service(); pid = ensure(path, svc); name = yt_title(meta['title'])      # AutoReel uses the file name as the YouTube title
    words = {'title': yt_title(meta['title']), 'caption': meta['description'], 'tags': meta['tags'], 'privacy': 'public', 'categoryId': '27', 'aiGenerated': True, **{k: meta[k] for k in ('starterComment', 'thumbOffsetMs') if meta.get(k) is not None}, **({'thumbnailFileName': name + '.jpg'} if thumb else {})}
    have = {f['name']: f for f in svc.files().list(q=f"'{pid}' in parents and trashed=false", fields='files(id,name,webViewLink)', pageSize=1000).execute(num_retries=5).get('files', [])}
    # a file already there is never uploaded again: a re-run after a crash cannot post a reel twice
    put = lambda n, media: have.get(n) or svc.files().create(body={'name': n, 'parents': [pid]}, media_body=media, fields='id,webViewLink').execute(num_retries=5)
    put(name + '.json', MediaInMemoryUpload(json.dumps(words, ensure_ascii=False, indent=1).encode('utf-8'), mimetype='application/json'))
    if thumb: put(name + '.jpg', MediaFileUpload(str(thumb), mimetype='image/jpeg'))
    return put(name + '.mp4', MediaFileUpload(str(video), mimetype='video/mp4', resumable=True))['webViewLink']
