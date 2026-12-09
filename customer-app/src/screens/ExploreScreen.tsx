import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Image,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Shadows } from '../theme/colors';
import { Business } from '../types';
import { CustomerApi } from '../services/api';
import { SearchIcon, CheckIcon, PiggyBankSketchIcon } from '../components/Icons';

interface ExploreScreenProps {
  onJoinSuccess: () => void;
}

export const ExploreScreen: React.FC<ExploreScreenProps> = ({ onJoinSuccess }) => {
  const [venues, setVenues] = useState<Business[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [joinedBizMap, setJoinedBizMap] = useState<Record<string, boolean>>({});

  const loadVenues = async () => {
    const list = await CustomerApi.getVenues(selectedCategory, searchQuery);
    setVenues(list);

    const userCards = await CustomerApi.getCards();
    const map: Record<string, boolean> = {};
    userCards.forEach((c) => {
      map[c.businessId] = true;
    });
    setJoinedBizMap(map);
  };

  useEffect(() => {
    loadVenues();
  }, [selectedCategory, searchQuery]);

  const categories = ['All', ...Array.from(new Set(venues.map((v) => v.industry).filter(Boolean)))];

  const handleJoin = async (venue: Business) => {
    setJoiningId(venue.id);
    const primaryCampaign = venue.campaigns?.[0];
    if (primaryCampaign) {
      await CustomerApi.joinCampaign(venue.id, primaryCampaign.id);
    } else {
      await CustomerApi.joinVenue(venue.id);
    }
    setJoinedBizMap((prev) => ({ ...prev, [venue.id]: true }));
    setJoiningId(null);
    onJoinSuccess();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.centerLogoContainer}>
          <Image
            source={require('../../assets/logo.png')}
            style={styles.headerLogo}
            resizeMode="contain"
          />
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <SearchIcon size={16} color="#64748B" strokeWidth={2} />
          <TextInput
            placeholder="Search venue or location..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
        </View>

        {/* Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryPills}
        >
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.catBtn, isSelected && styles.catBtnActive]}
                onPress={() => setSelectedCategory(cat)}
                activeOpacity={0.7}
              >
                <Text style={[styles.catBtnText, isSelected && styles.catBtnTextActive]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Venue List */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {venues.length === 0 ? (
          <View style={styles.emptyContainer}>
            <PiggyBankSketchIcon size={72} color="#94A3B8" strokeWidth={1.5} />
            <Text style={styles.emptyTitle}>No Venues Available</Text>
            <Text style={styles.emptySub}>
              New participating merchant venues will automatically appear here once registered.
            </Text>
          </View>
        ) : (
          venues.map((venue) => {
            const primaryCampaign = venue.campaigns?.[0];
            const isJoined = !!joinedBizMap[venue.id];

            return (
              <View key={venue.id} style={[styles.venueCard, Shadows.card]}>
                {/* Optional Cover Banner */}
                {primaryCampaign?.bannerImage ? (
                  <View style={styles.cardCoverContainer}>
                    <Image
                      source={{ uri: primaryCampaign.bannerImage }}
                      style={styles.cardCoverImg}
                      resizeMode="cover"
                    />
                  </View>
                ) : null}

                {/* Venue Header + Direct Join Button */}
                <View style={styles.cardHeader}>
                  <View style={styles.venueLogo}>
                    {venue.logo ? (
                      <Image source={{ uri: venue.logo }} style={styles.venueLogoImg} resizeMode="cover" />
                    ) : (
                      <Text style={styles.venueLogoText}>
                        {venue.name.substring(0, 2).toUpperCase()}
                      </Text>
                    )}
                  </View>

                  <View style={{ flex: 1, paddingRight: 8 }}>
                    <Text style={styles.venueName} numberOfLines={1}>
                      {venue.name}
                    </Text>
                    <View style={styles.venueMetaRow}>
                      <Text style={styles.metaIndustry}>{venue.industry}</Text>
                      {venue.city ? (
                        <>
                          <Text style={styles.metaDot}>•</Text>
                          <Text style={styles.metaCity}>{venue.city}</Text>
                        </>
                      ) : null}
                    </View>
                  </View>

                  {isJoined ? (
                    <View style={styles.joinedPill}>
                      <CheckIcon size={12} color="#059669" strokeWidth={2.5} />
                      <Text style={styles.joinedPillText}>In Wallet</Text>
                    </View>
                  ) : primaryCampaign ? (
                    <TouchableOpacity
                      style={styles.joinBtn}
                      onPress={() => handleJoin(venue)}
                      disabled={joiningId === venue.id}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.joinBtnText}>
                        {joiningId === venue.id ? 'Joining...' : '+ Join'}
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>

                {/* Single Visit & Stamp Reward Box */}
                {primaryCampaign ? (
                  <View style={styles.rewardCardBox}>
                    <View style={styles.rewardTopRow}>
                      <View style={styles.visitsBadge}>
                        <Text style={styles.visitsBadgeText}>
                          {primaryCampaign.targetStamps} VISITS STAMP CARD
                        </Text>
                      </View>
                      <Text style={styles.stampHintText}>1 stamp / visit</Text>
                    </View>

                    <View style={styles.rewardRow}>
                      <View style={styles.rewardIconBox}>
                        <Text style={{ fontSize: 13 }}>🎁</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.rewardLabel}>REWARD</Text>
                        <Text style={styles.rewardTitle} numberOfLines={2}>
                          {primaryCampaign.rewardTitle}
                        </Text>
                        {(primaryCampaign.startDate || primaryCampaign.endDate) ? (
                          <Text style={{ fontSize: 11, fontWeight: '600', color: '#B45309', marginTop: 3 }}>
                            Valid:{' '}
                            {primaryCampaign.startDate
                              ? new Date(primaryCampaign.startDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                              : 'Today'}{' '}
                            –{' '}
                            {primaryCampaign.endDate
                              ? new Date(primaryCampaign.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                              : 'Ongoing'}
                          </Text>
                        ) : null}
                      </View>
                    </View>

                    <TouchableOpacity
                      style={{
                        marginTop: 10,
                        backgroundColor: '#FFFBEB',
                        borderWidth: 1,
                        borderColor: '#FDE68A',
                        paddingVertical: 9,
                        borderRadius: 10,
                        alignItems: 'center',
                      }}
                      activeOpacity={0.85}
                      onPress={() =>
                        Linking.openURL(`https://goldstamp.vercel.app/business/${venue.slug}`)
                      }
                    >
                      <Text style={{ fontSize: 12, fontWeight: '700', color: '#B45309' }}>
                        View Menu &amp; Order
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.noOfferBox}>
                    <PiggyBankSketchIcon size={44} color="#94A3B8" strokeWidth={1.6} />
                    <Text style={styles.noOfferTitle}>No Reward Offer Yet</Text>
                    <Text style={styles.noOfferSub}>
                      This venue hasn&apos;t set up its visit reward yet.
                    </Text>
                  </View>
                )}
              </View>
            );
          })
        )}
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
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  centerLogoContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  headerLogo: {
    height: 32,
    width: 130,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    paddingVertical: 0,
  },
  categoryPills: {
    gap: 8,
    paddingBottom: 4,
  },
  catBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  catBtnActive: {
    backgroundColor: '#000000',
    borderColor: '#000000',
  },
  catBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  catBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  venueCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    overflow: 'hidden',
  },
  cardCoverContainer: {
    height: 115,
    marginHorizontal: -16,
    marginTop: -16,
    marginBottom: 14,
    backgroundColor: '#F1F5F9',
  },
  cardCoverImg: {
    width: '100%',
    height: '100%',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  venueLogo: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  venueLogoImg: {
    width: '100%',
    height: '100%',
  },
  venueLogoText: {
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
  venueMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  metaIndustry: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  metaDot: {
    color: '#CBD5E1',
    fontSize: 10,
  },
  metaCity: {
    fontSize: 12,
    color: '#94A3B8',
  },
  joinBtn: {
    backgroundColor: '#F59E0B',
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  joinBtnText: {
    color: '#0F172A',
    fontSize: 12,
    fontWeight: '800',
  },
  joinedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  joinedPillText: {
    color: '#065F46',
    fontSize: 11,
    fontWeight: '700',
  },
  rewardCardBox: {
    backgroundColor: '#FFFBEB',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 12,
    gap: 8,
  },
  rewardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  visitsBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  visitsBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
    letterSpacing: 0.4,
  },
  stampHintText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#92400E',
  },
  rewardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rewardIconBox: {
    width: 30,
    height: 30,
    borderRadius: 6,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#D97706',
    letterSpacing: 0.5,
  },
  rewardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  noOfferBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    alignItems: 'center',
    gap: 4,
  },
  noOfferTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 4,
  },
  noOfferSub: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'center',
  },
  emptyContainer: {
    paddingVertical: 60,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 8,
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
});
