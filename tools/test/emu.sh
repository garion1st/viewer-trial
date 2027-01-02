#!/bin/bash
# 가속 장치(KVM)가 없는 곳에서 안드로이드 14 가상 폰 켜기. 먼저 README의 「가상 폰」대로 SDK를 받아 둔다
export TRIAL_WORK=${TRIAL_WORK:-/tmp/trial-test}; W=$TRIAL_WORK
mkdir -p $W/avd/t34.avd
printf 'avd.ini.encoding=UTF-8\npath=%s\npath.rel=avd/t34.avd\ntarget=android-34\n' "$W/avd/t34.avd" > $W/avd/t34.ini
cat > $W/avd/t34.avd/config.ini <<C
AvdId=t34
abi.type=x86_64
hw.cpu.arch=x86_64
hw.cpu.ncore=4
hw.ramSize=3072
hw.lcd.width=720
hw.lcd.height=1560
hw.lcd.density=320
hw.gpu.enabled=yes
hw.gpu.mode=swiftshader_indirect
hw.keyboard=yes
hw.mainKeys=no
disk.dataPartition.size=3G
image.sysdir.1=system-images/android-34/default/x86_64/
tag.id=default
C
export ANDROID_HOME=$W/sdk ANDROID_SDK_ROOT=$W/sdk ANDROID_AVD_HOME=$W/avd ANDROID_EMULATOR_HOME=$W/avd
# 느린 곳에서는 안드로이드 감시 장치(Watchdog)가 부팅 중인 시스템을 「멈췄다」고 보고 죽여서 부팅이 끝없이 되풀이된다.
# adb가 붙자마자 제한 시간을 20배로 늘리고 시스템을 한 번 다시 띄운다
if [ ! -e /dev/kvm ]; then ( A=$W/sdk/platform-tools/adb
  until [ "$(timeout 20 $A shell echo ok 2>/dev/null | tr -d '\r')" = ok ]; do sleep 5; done
  timeout 30 $A root; sleep 3; timeout 60 $A wait-for-device
  timeout 60 $A shell 'setprop ro.hw_timeout_multiplier 20; stop; sleep 2; start; echo "제한 시간 배수: $(getprop ro.hw_timeout_multiplier)"' ) & fi
[ -e /dev/kvm ] && ACC=on || { ACC=off; export ANDROID_I_WANT_MY_TCG=yes; }
exec $W/sdk/emulator/emulator -avd t34 -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -accel $ACC -gpu swiftshader_indirect
