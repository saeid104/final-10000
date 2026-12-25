package ir.shiftyar.app;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONException;

@CapacitorPlugin(name = "ShiftAlarm", permissions = {
    @Permission(alias = "notifications", strings = { Manifest.permission.POST_NOTIFICATIONS })
})
public class ShiftAlarmPlugin extends Plugin {
    private boolean notificationsEnabled() {
        if (!NotificationManagerCompat.from(getContext()).areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = (NotificationManager) getContext().getSystemService(android.content.Context.NOTIFICATION_SERVICE);
            if (manager == null) return false;
            NotificationChannel channel = manager.getNotificationChannel("shift_alarm_ringing_v2");
            if (channel != null && channel.getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
        }
        return true;
    }

    private void returnStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("exactAlarms", ShiftAlarmScheduler.canSchedule(getContext()));
        result.put("notifications", notificationsEnabled());
        call.resolve(result);
    }

    @PluginMethod
    public void status(PluginCall call) {
        returnStatus(call);
    }

    @PluginMethod
    public void requestNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && getPermissionState("notifications") != PermissionState.GRANTED) {
            requestPermissionForAlias("notifications", call, "notificationPermissionResult");
        } else {
            returnStatus(call);
        }
    }

    @PermissionCallback
    private void notificationPermissionResult(PluginCall call) {
        returnStatus(call);
    }

    @PluginMethod
    public void openExactAlarmSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || ShiftAlarmScheduler.canSchedule(getContext())) {
            returnStatus(call);
            return;
        }
        try {
            Intent intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM);
            intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            getActivity().startActivity(intent);
            call.resolve();
        } catch (Exception exception) {
            call.reject("Unable to open exact alarm settings", exception);
        }
    }

    @PluginMethod
    public void replace(PluginCall call) {
        JSArray times = call.getArray("times");
        if (times == null) {
            call.reject("Missing alarm times");
            return;
        }
        if (times.length() > 0 && !notificationsEnabled()) {
            call.reject("Notification permission unavailable");
            return;
        }
        try {
            ShiftAlarmScheduler.replace(getContext(), times);
            call.resolve();
        } catch (JSONException | RuntimeException exception) {
            call.reject("Unable to update alarm schedule", exception);
        }
    }

    @PluginMethod
    public void sleepStatus(PluginCall call) {
        JSObject result = new JSObject();
        result.put("time", ShiftAlarmScheduler.getSleepTime(getContext()));
        call.resolve(result);
    }

    @PluginMethod
    public void setSleepAlarm(PluginCall call) {
        Long time = call.getLong("time");
        if (time == null || (time != 0 && !notificationsEnabled())) {
            call.reject("Alarm time or notification permission unavailable");
            return;
        }
        try {
            ShiftAlarmScheduler.setSleepTime(getContext(), time);
            call.resolve();
        } catch (RuntimeException exception) {
            call.reject("Unable to update sleep alarm", exception);
        }
    }

    @PluginMethod
    public void test(PluginCall call) {
        if (!ShiftAlarmScheduler.canSchedule(getContext()) || !notificationsEnabled()) {
            call.reject("Alarm permissions unavailable");
            return;
        }
        try {
            ShiftAlarmScheduler.scheduleTest(getContext(), call.getInt("minutes", 1));
            call.resolve();
        } catch (RuntimeException exception) {
            call.reject("Unable to schedule test alarm", exception);
        }
    }

    @PluginMethod
    public void stopRinging(PluginCall call) {
        getContext().stopService(new Intent(getContext(), ShiftAlarmService.class));
        call.resolve();
    }
}
