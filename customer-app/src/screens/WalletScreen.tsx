import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Image,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Shadows } from '../theme/colors';
import { LoyaltyCard } from '../types';
import { CustomerApi } from '../services/api';
import { CheckIcon, PiggyBankSketchIcon } from '../components/Icons';

interface WalletScreenProps {
  onNavigateToScan: () => void;
  onNavigateToExplore: () => void;
}

export const WalletScreen: React.FC<WalletScreenProps> = ({ onNavigateToScan, onNavigateToExplore }) => {
  const [cards, setCards] = useState<LoyaltyCard[]>([]);
  const [redeemedCount, setRedeemedCount] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadCards = async () => {
    setLoading(true);
    const [cardData, voucherData] = await Promise.all([
      CustomerApi.getCards(),
      CustomerApi.getVouchers(),
    ]);
    setCards(cardData);
    setRedeemedCount(voucherData.filter((v) => v.status === 'REDEEMED').length);
    setLoading(false);
  };

  useEffect(() => {
    loadCards();
  }, []);

  const activeCard = cards[selectedIndex] || cards[0];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header with Centered Brand Logo */}
      <View style={styles.header}>
        <Image
          source={require('../../assets/logo.png')}
          style={styles.headerLogo}
          resizeMode="contain"
        />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Venue Switcher Pills (if customer joined multiple venues) */}
        {cards.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.pillsContainer}
          >
            {cards.map((c, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <TouchableOpacity
                  key={c.id || idx}
                  onPress={() => setSelectedIndex(idx)}
                  style={[styles.pillBtn, isSelected && styles.pillBtnActive]}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.pillText, isSelected && styles.pillTextActive]} numberOfLines={1}>
                    {c.businessName}
                  </Text>
                  <Text style={[styles.pillBadge, isSelected && styles.pillBadgeActive]}>
                    {c.currentStamps}/{c.targetStamps}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* DIRECT SINGLE VISIT STAMP CARD */}
        {activeCard ? (
          <View style={[styles.cardContainer, Shadows.card]}>
            {activeCard.bannerImage ? (
              <View style={styles.cardBannerHeader}>
                <Image
                  source={{ uri: activeCard.bannerImage }}
                  style={styles.cardBannerImg}
                  resizeMode="cover"
                />
              </View>
            ) : null}

            {/* Venue Header */}
            <View style={styles.cardHeader}>
              <View style={styles.headerLeft}>
                <View style={styles.logoBadge}>
                  {activeCard.businessLogo ? (
                    <Image source={{ uri: activeCard.businessLogo }} style={styles.logoBadgeImg} resizeMode="cover" />
                  ) : (
                    <Text style={styles.logoBadgeText}>
                      {activeCard.businessName.substring(0, 2).toUpperCase()}
                    </Text>
                  )}
                </View>
                <View style={{ flex: 1, paddingRight: 4 }}>
                  <Text style={styles.venueName} numberOfLines={1}>
                    {activeCard.businessName}
                  </Text>
                  <Text style={styles.industryTag}>{activeCard.industry}</Text>
                </View>
              </View>
              <View style={styles.stampFractionBadge}>
                <Text style={styles.stampFractionText}>
                  {activeCard.currentStamps}/{activeCard.targetStamps}
                </Text>
              </View>
            </View>

            {/* Direct Reward Highlight */}
            <View style={styles.rewardStrip}>
              <Text style={styles.rewardLabel}>REWARD ON {activeCard.targetStamps} VISITS</Text>
              <Text style={styles.rewardTitle}>{activeCard.rewardTitle}</Text>
              {(activeCard.startDate || activeCard.endDate) ? (
                <Text style={styles.validityText}>
                  Valid:{' '}
                  {activeCard.startDate
                    ? new Date(activeCard.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                    : 'Today'}{' '}
                  –{' '}
                  {activeCard.endDate
                    ? new Date(activeCard.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                    : 'Ongoing'}
                </Text>
              ) : null}
            </View>

            {/* Stamp Slots Matrix */}
            <View style={styles.slotsGrid}>
              {Array.from({ length: activeCard.targetStamps }).map((_, index) => {
                const slotNum = index + 1;
                const isStamped = slotNum <= activeCard.currentStamps;
                const isNext = slotNum === activeCard.currentStamps + 1;
                const isFinal = slotNum === activeCard.targetStamps;

                return (
                  <View
                    key={index}
                    style={[
                      styles.slot,
                      isStamped && styles.slotStamped,
                      isNext && styles.slotNext,
                      isFinal && !isStamped && styles.slotFinal,
                    ]}
                  >
                    {isStamped ? (
                      <CheckIcon size={18} color="#000000" strokeWidth={2.4} />
                    ) : isFinal ? (
                      <Text style={styles.slotPerkText}>Reward</Text>
                    ) : (
                      <Text style={[styles.slotNum, isNext && styles.slotNumNext]}>{slotNum}</Text>
                    )}
                  </View>
                );
              })}
            </View>

            {/* Progress Bar */}
            <View style={styles.progressSection}>
              <View style={styles.progressRow}>
                <Text style={styles.progressLabel}>Progress</Text>
                <Text style={styles.progressPercent}>
                  {Math.round((activeCard.currentStamps / activeCard.targetStamps) * 100)}%
                </Text>
              </View>
              <View style={styles.progressBarTrack}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${Math.min(100, (activeCard.currentStamps / activeCard.targetStamps) * 100)}%` },
                  ]}
                />
              </View>

              <Text style={styles.remainingHint}>
                {activeCard.targetStamps - activeCard.currentStamps > 0
                  ? `${activeCard.targetStamps - activeCard.currentStamps} visits remaining for your reward`
                  : 'Reward unlocked! Check your Rewards tab.'}
              </Text>
            </View>

            {/* Scan Counter QR CTA */}
            <TouchableOpacity
              style={styles.scanActionBtn}
              onPress={onNavigateToScan}
              activeOpacity={0.85}
            >
              <Text style={styles.scanActionBtnText}>Scan Counter QR</Text>
            </TouchableOpacity>

            {/* Web Menu & Quick Order */}
            {activeCard.businessSlug ? (
              <TouchableOpacity
                style={styles.menuActionBtn}
                onPress={() =>
                  Linking.openURL(`https://goldstamp.vercel.app/business/${activeCard.businessSlug}`)
                }
                activeOpacity={0.85}
              >
                <Text style={styles.menuActionText}>View Menu &amp; Order</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        ) : (
          /* EMPTY WALLET STATE */
          <View style={[styles.emptyContainer, Shadows.card]}>
            <PiggyBankSketchIcon size={80} color="#94A3B8" strokeWidth={1.5} />
            <Text style={styles.emptyTitle}>Your Wallet is Empty</Text>
            <Text style={styles.emptySubtitle}>
              Join a shop from the Venues tab to start collecting visit stamps &amp; rewards!
            </Text>
            <TouchableOpacity style={styles.exploreBtn} onPress={onNavigateToExplore} activeOpacity={0.85}>
              <Text style={styles.exploreBtnText}>Explore Venues</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Quick Stats Banner */}
        <View style={styles.statsBanner}>
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{cards.length}</Text>
            <Text style={styles.statLabel}>Joined Venues</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>
              {cards.reduce((sum, c) => sum + c.totalVisits, 0)}
            </Text>
            <Text style={styles.statLabel}>Total Visits</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statBox}>
            <Text style={styles.statValue}>{redeemedCount}</Text>
            <Text style={styles.statLabel}>Redeemed</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerLogo: {
    height: 32,
    width: 130,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
  },
  pillsContainer: {
    gap: 8,
    paddingBottom: 12,
  },
  pillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pillBtnActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  pillText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '700',
    maxWidth: 140,
  },
  pillTextActive: {
    color: '#FFFFFF',
  },
  pillBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
  },
  pillBadgeActive: {
    color: '#F59E0B',
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  cardBannerHeader: {
    height: 125,
    width: '100%',
    backgroundColor: '#F1F5F9',
  },
  cardBannerImg: {
    width: '100%',
    height: '100%',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoBadgeImg: {
    width: '100%',
    height: '100%',
  },
  logoBadgeText: {
    color: '#F59E0B',
    fontSize: 15,
    fontWeight: '800',
  },
  venueName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  industryTag: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  stampFractionBadge: {
    backgroundColor: '#FEF3C7',
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  stampFractionText: {
    color: '#B45309',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  rewardStrip: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFBEB',
    borderBottomWidth: 1,
    borderBottomColor: '#FEF3C7',
  },
  rewardLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#D97706',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  rewardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  validityText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#B45309',
    marginTop: 4,
  },
  slotsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
    justifyContent: 'center',
  },
  slot: {
    width: 52,
    height: 52,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotStamped: {
    backgroundColor: '#F59E0B',
    borderColor: '#D97706',
  },
  slotNext: {
    borderColor: '#F59E0B',
    borderStyle: 'dashed',
    backgroundColor: '#FFFBEB',
  },
  slotFinal: {
    borderColor: '#D97706',
    backgroundColor: '#FFFBEB',
  },
  slotNum: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
  },
  slotNumNext: {
    color: '#B45309',
  },
  slotPerkText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#D97706',
    textTransform: 'uppercase',
  },
  progressSection: {
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  progressPercent: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
    borderRadius: 3,
  },
  remainingHint: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'center',
  },
  scanActionBtn: {
    backgroundColor: '#F59E0B',
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanActionBtnText: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  menuActionBtn: {
    backgroundColor: '#FFFBEB',
    borderTopWidth: 1,
    borderTopColor: '#FDE68A',
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuActionText: {
    color: '#B45309',
    fontSize: 12,
    fontWeight: '700',
  },
  emptyContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 6,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    maxWidth: 280,
  },
  exploreBtn: {
    backgroundColor: '#F59E0B',
    paddingVertical: 10,
    paddingHorizontal: 22,
    borderRadius: 8,
    marginTop: 4,
  },
  exploreBtnText: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  statsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 14,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  statLabel: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#F1F5F9',
  },
});
