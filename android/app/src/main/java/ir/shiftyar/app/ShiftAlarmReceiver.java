package ir.shiftyar.app;

import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;

public class ShiftAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction()) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction()) || "android.app.action.SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED".equals(intent.getAction())) {
            try { ShiftAlarmScheduler.restore(context); } catch (Exception ignored) {}
            return;
        }
        if (intent.getIntExtra("alarm_index", -1) == ShiftAlarmScheduler.TEST_INDEX) ShiftAlarmScheduler.clearTest(context);
        if (intent.getIntExtra("alarm_index", -1) == ShiftAlarmScheduler.SLEEP_INDEX) ShiftAlarmScheduler.clearSleep(context);
        try {
            Intent service = new Intent(context, ShiftAlarmService.class);
            service.putExtra("sleep_alarm", intent.getIntExtra("alarm_index", -1) == ShiftAlarmScheduler.SLEEP_INDEX);
            ContextCompat.startForegroundService(context, service);
            return;
        } catch (RuntimeException exception) {}
        String channelId = "shift_alarm_v1";
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(channelId, "هشدار شیفت", NotificationManager.IMPORTANCE_HIGH);
            channel.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM), new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).build());
            channel.enableVibration(true);
            context.getSystemService(NotificationManager.class).createNotificationChannel(channel);
        }
        PendingIntent open = PendingIntent.getActivity(context, 0, new Intent(context, MainActivity.class), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        NotificationCompat.Builder notification = new NotificationCompat.Builder(context, channelId)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle(intent.getIntExtra("alarm_index", -1) == ShiftAlarmScheduler.SLEEP_INDEX ? "زمان بیدار شدن از خواب" : "زمان بیدار شدن برای شیفت")
            .setContentText("برای بررسی برنامه را باز کنید.")
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(open);
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) notification.setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM));
        try { NotificationManagerCompat.from(context).notify(intent.getIntExtra("alarm_index", 0), notification.build()); } catch (SecurityException ignored) {}
    }
}
