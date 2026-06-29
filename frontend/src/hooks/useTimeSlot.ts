import { useState, useEffect } from 'react';
import type { TimePeriod, TimeSlot } from '../types';
import { getCurrentMealPeriod, TIME_SLOTS } from '../utils/timeUtils';

interface PeriodMeta {
  greeting: string;
  timeLabel: string;
  emoji: string;
  bannerMessage: string;
}

const PERIOD_META: Record<TimePeriod, PeriodMeta> = {
  breakfast: {
    greeting:      'Good Morning',
    timeLabel:     'Breakfast Menu',
    emoji:         '☀️',
    bannerMessage: "Good Morning, Nagercoil! Today's Breakfast Menu is Ready",
  },
  lunch: {
    greeting:      'Good Afternoon',
    timeLabel:     'Lunch Menu',
    emoji:         '🌤️',
    bannerMessage: "Good Afternoon, Nagercoil! Today's Lunch Menu is Ready",
  },
  evening: {
    greeting:      'Good Evening',
    timeLabel:     'Evening Snacks',
    emoji:         '🌆',
    bannerMessage: 'Good Evening, Nagercoil! Evening Snacks & Refreshments are Ready',
  },
  dinner: {
    greeting:      'Good Night',
    timeLabel:     'Dinner Menu',
    emoji:         '🌙',
    bannerMessage: "Good Night, Nagercoil! Tonight's Dinner Menu is Ready",
  },
};

function getFormattedTime(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour:   '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export interface TimeSlotState {
  period:        TimePeriod;
  slot:          TimeSlot;
  greeting:      string;
  timeLabel:     string;
  emoji:         string;
  bannerMessage: string;
  liveClock:     string;
}

export function useTimeSlot(): TimeSlotState {
  const [period, setPeriod]     = useState<TimePeriod>(getCurrentMealPeriod);
  const [liveClock, setLiveClock] = useState<string>(getFormattedTime());

  useEffect(() => {
    // Check period every minute
    const periodTimer = setInterval(() => setPeriod(getCurrentMealPeriod()), 60_000);
    // Update clock every second
    const clockTimer  = setInterval(() => setLiveClock(getFormattedTime()), 1_000);
    return () => { clearInterval(periodTimer); clearInterval(clockTimer); };
  }, []);

  const meta = PERIOD_META[period];

  return {
    period,
    slot:          TIME_SLOTS[period],
    greeting:      meta.greeting,
    timeLabel:     meta.timeLabel,
    emoji:         meta.emoji,
    bannerMessage: meta.bannerMessage,
    liveClock,
  };
}
