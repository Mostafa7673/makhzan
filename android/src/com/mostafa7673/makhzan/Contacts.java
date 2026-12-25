package com.mostafa7673.makhzan;

import android.content.ContentResolver;
import android.database.Cursor;
import android.provider.ContactsContract.CommonDataKinds.Phone;

import org.json.JSONArray;

import java.util.HashSet;
import java.util.Set;

/** Reads every name and number saved on the phone, as [[name, number], ...]. */
final class Contacts {
    private Contacts() { }

    static JSONArray read(ContentResolver resolver) {
        JSONArray out = new JSONArray();
        Set<String> seen = new HashSet<>();
        String[] cols = {Phone.DISPLAY_NAME, Phone.NUMBER};
        try (Cursor c = resolver.query(Phone.CONTENT_URI, cols, null, null, Phone.DISPLAY_NAME + " ASC")) {
            while (c != null && c.moveToNext()) {
                String name = c.getString(0), number = c.getString(1);
                if (name == null || number == null) continue;
                name = name.trim();
                number = number.replaceAll("[^0-9+\u0660-\u0669]", "");
                if (name.isEmpty() || number.isEmpty() || !seen.add(name + "\t" + number)) continue;
                out.put(new JSONArray().put(name).put(number));
            }
        }
        return out;
    }
}
