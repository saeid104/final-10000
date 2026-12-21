package ir.shiftyar.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import org.json.JSONArray;
import org.json.JSONException;

public final class ShiftAlarmScheduler {
    private static final String PREFS = "shift_alarm_schedule";
    private static final String TIMES = "times";

    private ShiftAlarmScheduler() {}

    private static PendingIntent alarmIntent(Context context, int index) {
        Intent intent = new Intent(context, ShiftAlarmReceiver.class);
        intent.putExtra("alarm_index", index);
        return PendingIntent.getBroadcast(context, index, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    public static boolean canSchedule(Context context) {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        return manager != null && (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || manager.canScheduleExactAlarms());
    }

    public static void scheduleTest(Context context) {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null || !canSchedule(context)) throw new IllegalStateException("Exact alarm permission unavailable");
        PendingIntent show = PendingIntent.getActivity(context, 0, new Intent(context, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        manager.setAlarmClock(new AlarmManager.AlarmClockInfo(System.currentTimeMillis() + 60000L, show), alarmIntent(context, 9999));
    }

    public static void replace(Context context, JSONArray times) throws JSONException {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null) throw new IllegalStateException("Alarm service unavailable");
        if (times.length() > 0 && !canSchedule(context)) throw new IllegalStateException("Exact alarm permission unavailable");
        if (times.length() > 366) throw new IllegalArgumentException("Too many alarms");
        for (int index = 0; index < times.length(); index++) {
            if (times.getLong(index) <= System.currentTimeMillis()) throw new IllegalArgumentException("Alarm must be in the future");
        }
        JSONArray previous = new JSONArray(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(TIMES, "[]"));
        if (!context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(TIMES, times.toString()).commit()) throw new IllegalStateException("Unable to save alarm schedule");
        try {
            schedule(context, manager, times);
            for (int index = times.length(); index < previous.length(); index++) manager.cancel(alarmIntent(context, index));
        } catch (JSONException | RuntimeException exception) {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(TIMES, previous.toString()).commit();
            for (int index = previous.length(); index < times.length(); index++) manager.cancel(alarmIntent(context, index));
            try { schedule(context, manager, previous); } catch (JSONException | RuntimeException ignored) {}
            throw exception;
        }
    }

    public static void restore(Context context) throws JSONException {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null || !canSchedule(context)) return;
        JSONArray times = new JSONArray(context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(TIMES, "[]"));
        schedule(context, manager, times);
    }

    private static void schedule(Context context, AlarmManager manager, JSONArray times) throws JSONException {
        PendingIntent show = PendingIntent.getActivity(context, 0, new Intent(context, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        for (int index = 0; index < times.length(); index++) {
            long when = times.getLong(index);
            if (when > System.currentTimeMillis()) manager.setAlarmClock(new AlarmManager.AlarmClockInfo(when, show), alarmIntent(context, index));
        }
    }
}
