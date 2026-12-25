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
    private static final String TEST_TIME = "test_time";
    private static final String SLEEP_TIME = "sleep_time";
    public static final int TEST_INDEX = 9999;
    public static final int SLEEP_INDEX = 9998;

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

    public static void scheduleTest(Context context, int minutes) {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null || !canSchedule(context)) throw new IllegalStateException("Exact alarm permission unavailable");
        if (minutes != 1 && minutes != 5) throw new IllegalArgumentException("Invalid test interval");
        long previous = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(TEST_TIME, 0);
        long when = System.currentTimeMillis() + minutes * 60000L;
        if (!context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putLong(TEST_TIME, when).commit()) throw new IllegalStateException("Unable to save test alarm");
        try {
            scheduleTestAt(context, manager, when);
        } catch (RuntimeException exception) {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putLong(TEST_TIME, previous).commit();
            throw exception;
        }
    }

    private static void scheduleTestAt(Context context, AlarmManager manager, long when) {
        PendingIntent show = PendingIntent.getActivity(context, 0, new Intent(context, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        manager.setAlarmClock(new AlarmManager.AlarmClockInfo(when, show), alarmIntent(context, TEST_INDEX));
    }

    public static void clearTest(Context context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(TEST_TIME).apply();
    }

    public static long getSleepTime(Context context) {
        return context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(SLEEP_TIME, 0);
    }

    public static void setSleepTime(Context context, long when) {
        AlarmManager manager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (manager == null) throw new IllegalStateException("Alarm service unavailable");
        if (when != 0 && (!canSchedule(context) || when <= System.currentTimeMillis())) throw new IllegalArgumentException("Invalid sleep alarm time");
        long previous = getSleepTime(context);
        if (!context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putLong(SLEEP_TIME, when).commit()) throw new IllegalStateException("Unable to save sleep alarm");
        try {
            if (when == 0) manager.cancel(alarmIntent(context, SLEEP_INDEX));
            else scheduleSleepAt(context, manager, when);
        } catch (RuntimeException exception) {
            context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putLong(SLEEP_TIME, previous).commit();
            throw exception;
        }
    }

    private static void scheduleSleepAt(Context context, AlarmManager manager, long when) {
        PendingIntent show = PendingIntent.getActivity(context, 0, new Intent(context, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        manager.setAlarmClock(new AlarmManager.AlarmClockInfo(when, show), alarmIntent(context, SLEEP_INDEX));
    }

    public static void clearSleep(Context context) {
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().remove(SLEEP_TIME).apply();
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
        long testTime = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getLong(TEST_TIME, 0);
        if (testTime > System.currentTimeMillis()) scheduleTestAt(context, manager, testTime);
        else if (testTime != 0) clearTest(context);
        long sleepTime = getSleepTime(context);
        if (sleepTime > System.currentTimeMillis()) scheduleSleepAt(context, manager, sleepTime);
        else if (sleepTime != 0) clearSleep(context);
    }

    private static void schedule(Context context, AlarmManager manager, JSONArray times) throws JSONException {
        PendingIntent show = PendingIntent.getActivity(context, 0, new Intent(context, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        for (int index = 0; index < times.length(); index++) {
            long when = times.getLong(index);
            if (when > System.currentTimeMillis()) manager.setAlarmClock(new AlarmManager.AlarmClockInfo(when, show), alarmIntent(context, index));
        }
    }
}
