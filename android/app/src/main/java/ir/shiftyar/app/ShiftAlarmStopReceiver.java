package ir.shiftyar.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class ShiftAlarmStopReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        context.stopService(new Intent(context, ShiftAlarmService.class));
    }
}
