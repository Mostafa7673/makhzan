package com.mostafa7673.makhzan;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import android.webkit.MimeTypeMap;

import java.io.File;
import java.io.FileNotFoundException;

/** Hands one file from the app's own cache folder to another app (WhatsApp, the camera) when the user asks for it. */
public final class Files extends ContentProvider {
    private static final String AUTHORITY = "com.mostafa7673.makhzan.files";

    static File file(Context context, String name) {
        File dir = new File(context.getCacheDir(), "out");
        dir.mkdirs();
        return new File(dir, name.replaceAll("[\\\\/:*?\"<>|\\x00-\\x1f]", "_"));
    }

    static Uri uri(File file) {
        return new Uri.Builder().scheme("content").authority(AUTHORITY).appendPath(file.getName()).build();
    }

    static boolean ours(Uri uri) {
        String a = uri.getAuthority();
        return a != null && a.substring(a.indexOf('@') + 1).equals(AUTHORITY);
    }

    private File find(Uri uri) throws FileNotFoundException {
        String name = uri.getLastPathSegment();
        File f = name == null || name.equals("..") ? null : file(getContext(), name);
        if (f == null || !f.isFile()) throw new FileNotFoundException(String.valueOf(uri));
        return f;
    }

    @Override
    public boolean onCreate() {
        return true;
    }

    @Override
    public ParcelFileDescriptor openFile(Uri uri, String mode) throws FileNotFoundException {
        return ParcelFileDescriptor.open(find(uri), ParcelFileDescriptor.parseMode(mode));
    }

    @Override
    public String getType(Uri uri) {
        String ext = MimeTypeMap.getFileExtensionFromUrl(uri.toString());
        String type = ext == null ? null : MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        return type == null ? "application/octet-stream" : type;
    }

    @Override
    public Cursor query(Uri uri, String[] projection, String selection, String[] args, String sort) {
        String[] cols = projection == null ? new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE} : projection;
        MatrixCursor out = new MatrixCursor(cols, 1);
        try {
            File f = find(uri);
            Object[] row = new Object[cols.length];
            for (int i = 0; i < cols.length; i++) {
                if (OpenableColumns.DISPLAY_NAME.equals(cols[i])) row[i] = f.getName();
                else if (OpenableColumns.SIZE.equals(cols[i])) row[i] = f.length();
            }
            out.addRow(row);
        } catch (FileNotFoundException e) {
            return out;
        }
        return out;
    }

    @Override
    public Uri insert(Uri uri, ContentValues values) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int delete(Uri uri, String selection, String[] args) {
        throw new UnsupportedOperationException();
    }

    @Override
    public int update(Uri uri, ContentValues values, String selection, String[] args) {
        throw new UnsupportedOperationException();
    }
}
