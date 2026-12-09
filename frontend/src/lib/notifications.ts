export interface StampAlertParams {
  userEmail?: string | null;
  userName?: string | null;
  businessName?: string;
  currentStamps?: number;
  milestoneTarget?: number;
  rewardTitle?: string;
  rewardUnlocked?: boolean;
}

/**
 * Triggers a zero-cost PWA/Browser notification on every stamp check-in,
 * and sends a free SMTP email alert when a customer unlocks a reward.
 */
export async function notifyStampOrReward(params: StampAlertParams): Promise<void> {
  if (typeof window === 'undefined') return;

  const {
    userEmail,
    userName,
    businessName = 'GoldStamp Venue',
    currentStamps = 1,
    milestoneTarget = 10,
    rewardTitle = 'Free Loyalty Reward',
    rewardUnlocked,
  } = params;

  const isUnlocked = Boolean(rewardUnlocked || currentStamps >= milestoneTarget);
  const remaining = Math.max(0, milestoneTarget - currentStamps);

  const title = isUnlocked
    ? `Reward Unlocked at ${businessName}!`
    : `Stamp Collected at ${businessName}`;
  const body = isUnlocked
    ? `You reached ${currentStamps}/${milestoneTarget} stamps! Open Rewards to claim: ${rewardTitle}.`
    : `Progress: ${currentStamps}/${milestoneTarget} stamps. ${remaining} more visit${remaining === 1 ? '' : 's'} to unlock your reward!`;
  const targetUrl = isUnlocked ? '/rewards' : '/loyalty';

  // 1. Free Browser / PWA Notification
  if ('Notification' in window && Notification.permission === 'granted') {
    try {
      if ('serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, {
          body,
          icon: '/logo-icon.png',
          badge: '/logo-icon.png',
          data: { url: targetUrl },
        });
      } else {
        new Notification(title, { body, icon: '/logo-icon.png' });
      }
    } catch {
      // Non-blocking
    }
  }

  // 2. Free Email Alert on Reward Unlock (uses existing Nodemailer SMTP)
  if (isUnlocked && userEmail) {
    try {
      await fetch('/api/notifications/reward-alert', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: userEmail,
          name: userName || undefined,
          businessName,
          rewardTitle,
          currentStamps,
          milestoneTarget,
          type: 'REWARD_UNLOCKED',
        }),
      });
    } catch {
      // Non-blocking
    }
  }
}
