"""Upload a finished video to Google Drive, into the folder Zapier watches.

Uses your own Google account through an OAuth refresh token (scope drive.file: this app can only see files and
folders it created itself). Secrets: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN.
Folder: DRIVE_FOLDER_NAME (default "AI Series - Ready to post"); created on the first run if missing.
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
    hits = svc.files().list(q=q, fields='files(id)', pageSize=1).execute().get('files', [])
    if hits: return hits[0]['id']
    return svc.files().create(body={'name': name, 'mimeType': 'application/vnd.google-apps.folder'}, fields='id').execute()['id']


def upload(path, fallback_name, title, description, tags):
    svc = service()
    fid = folder_id(svc, os.environ.get('DRIVE_FOLDER_NAME', 'Chess Shorts - Ready to post'))
    name = (title or fallback_name).replace('/', '-').strip()
    if name.lower().endswith('.mp4'): name = name[:-4]   # file name = YouTube title (no extension)
    body = {'name': name, 'parents': [fid], 'description': description,
            'properties': {'yt_title': (title or '')[:100], 'tags': ','.join(tags)[:100]}}
    f = svc.files().create(body=body, media_body=MediaFileUpload(str(path), mimetype='video/mp4', resumable=True), fields='id,webViewLink').execute()
    return f['webViewLink']


def upload_thumbnail(path, name):
    """Thumbnails go to their OWN folder so the posting Zaps never see them."""
    svc = service()
    fid = folder_id(svc, os.environ.get('DRIVE_THUMB_FOLDER_NAME', 'Chess Shorts - Thumbnails'))
    f = svc.files().create(body={'name': name, 'parents': [fid]}, media_body=MediaFileUpload(str(path), mimetype='image/jpeg'), fields='webViewLink').execute()
    return f['webViewLink']
