import { Tabs } from 'expo-router';
import {
  Badge,
  Icon,
  Label,
  NativeTabs,
  VectorIcon,
} from 'expo-router/unstable-native-tabs';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React, { useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { Colors } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useAppTheme } from '@/lib/app-theme';

function formatTabBadgeCount(count: number) {
  return count > 9 ? '9+' : String(count);
}

function usePendingShareInviteCount() {
  const [pendingInviteCount, setPendingInviteCount] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function refreshPendingInvites() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const inviteeEmail = session?.user.email?.trim().toLowerCase();

      if (!inviteeEmail) {
        if (isMounted) {
          setPendingInviteCount(0);
        }
        return;
      }

      const { count, error } = await supabase
        .from('agenda_shared_invites')
        .select('id', { count: 'exact', head: true })
        .eq('invitee_email', inviteeEmail)
        .is('accepted_at', null)
        .is('revoked_at', null)
        .gt('expires_at', new Date().toISOString());

      if (!isMounted) {
        return;
      }

      if (error) {
        console.warn('No se pudo cargar el badge de invitaciones', error);
        setPendingInviteCount(0);
        return;
      }

      setPendingInviteCount(count ?? 0);
    }

    void refreshPendingInvites();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(() => {
      void refreshPendingInvites();
    });
    const appStateSubscription = AppState.addEventListener(
      'change',
      (nextState) => {
        if (nextState === 'active') {
          void refreshPendingInvites();
        }
      },
    );
    const intervalId = setInterval(() => {
      void refreshPendingInvites();
    }, 60_000);

    return () => {
      isMounted = false;
      clearInterval(intervalId);
      appStateSubscription.remove();
      subscription.unsubscribe();
    };
  }, []);

  return pendingInviteCount;
}

export default function TabLayout() {
  const { resolvedTheme } = useAppTheme();
  const pendingShareInviteCount = usePendingShareInviteCount();
  const isWeb = Platform.OS === 'web';
  const settingsBadge =
    pendingShareInviteCount > 0
      ? formatTabBadgeCount(pendingShareInviteCount)
      : undefined;

  if (!isWeb) {
    const selectedColor = Colors[resolvedTheme].tint;
    const defaultColor = Colors[resolvedTheme].tabIconDefault;
    const backgroundColor = resolvedTheme === 'dark' ? '#111827' : '#FFFFFF';
    const blurEffect =
      resolvedTheme === 'dark'
        ? 'systemChromeMaterialDark'
        : 'systemChromeMaterialLight';

    return (
      <NativeTabs
        backgroundColor={Platform.OS === 'ios' ? null : backgroundColor}
        blurEffect={blurEffect}
        iconColor={{ default: defaultColor, selected: selectedColor }}
        labelStyle={{
          default: { color: defaultColor, fontWeight: '700' },
          selected: { color: selectedColor, fontWeight: '800' },
        }}
        labelVisibilityMode="labeled"
        minimizeBehavior="automatic"
        tintColor={selectedColor}
      >
        <NativeTabs.Trigger name="index">
          <Label>Agenda</Label>
          <Icon
            androidSrc={<VectorIcon family={MaterialIcons} name="event-note" />}
            sf={{ default: 'calendar', selected: 'calendar.badge.clock' }}
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="summary">
          <Label>Resumen</Label>
          <Icon
            androidSrc={<VectorIcon family={MaterialIcons} name="insights" />}
            sf={{ default: 'chart.bar', selected: 'chart.bar.fill' }}
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="explore">
          <Label>Ajustes</Label>
          {settingsBadge ? (
            <Badge selectedBackgroundColor="#E05D5D">{settingsBadge}</Badge>
          ) : null}
          <Icon
            androidSrc={<VectorIcon family={MaterialIcons} name="settings" />}
            sf={{ default: 'gearshape', selected: 'gearshape.fill' }}
          />
        </NativeTabs.Trigger>
      </NativeTabs>
    );
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors[resolvedTheme].tint,
        tabBarInactiveTintColor: Colors[resolvedTheme].tabIconDefault,
        tabBarStyle: [
          {
            backgroundColor: resolvedTheme === 'dark' ? '#111827' : '#FFFFFF',
            borderTopColor: resolvedTheme === 'dark' ? '#273244' : '#E5E7EB',
          },
          isWeb && {
            height: 66,
            paddingBottom: 8,
            paddingTop: 6,
          },
        ],
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarItemStyle: isWeb
          ? {
              marginHorizontal: 26,
            }
          : undefined,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Agenda',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="house.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="summary"
        options={{
          title: 'Resumen',
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="chart.bar.fill" color={color} />,
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'Ajustes',
          tabBarBadge: settingsBadge,
          tabBarBadgeStyle: {
            backgroundColor: '#E05D5D',
            color: '#FFFFFF',
            fontWeight: '800',
          },
          tabBarIcon: ({ color }) => <IconSymbol size={28} name="gearshape.fill" color={color} />,
        }}
      />
    </Tabs>
  );
}
