# Waste Water Pump Checker

Polls a POPFIRST Wi-Fi power failure alarm (Tuya / Smart Life) through the Tuya cloud API,
sends push alerts through [ntfy](https://ntfy.sh) when pump power drops or returns, and
serves a status page with outage history. No dependencies; Node 20+.

## Try it now (simulated device)

    npm run dev      # http://localhost:8080, with buttons to cut/restore power

## Hook up the real device

1. Pair the alarm in the Smart Life app (2.4GHz Wi-Fi only).
2. Create a cloud project at iot.tuya.com (Western America data center), link the Smart Life
   account to it, and copy the Access ID/Secret and the device ID.
3. `cp .env.example .env` and fill in the `TUYA_*` values and a long random `NTFY_TOPIC`.
4. `npm run discover` prints the device's data points. Set `TUYA_STATUS_CODE` / `TUYA_OK_VALUE`
   to the one that reflects mains power (blank falls back to the device's online flag).
5. `npm start`, and subscribe to your topic in the ntfy iPhone app.

## Notes

- State changes need `CONFIRM_READINGS` matching polls (default 2) to avoid false alarms.
- If the host loses power or internet, it can't see the outage. Run it somewhere that stays up,
  and keep the Smart Life app's own push alerts on as a backup.
- Unverified until the device is paired: which data point reports power loss.
