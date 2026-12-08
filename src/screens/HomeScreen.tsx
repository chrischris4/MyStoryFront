import { View, Text, Image, TouchableOpacity, Animated, useWindowDimensions, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HomeButton from '~/components/HomeButton';
import { Feather, FontAwesome } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { MainTabParamList } from '~/navigation/AppNavigator';
import Background from '~/components/Background';
import { useTheme } from '~/context/ThemeContext';
import LottieView from 'lottie-react-native';
import { useUserStore, isPremiumUser } from '~/store/useUserStore';
import PlatformBlur from '~/components/PlatformBlur';
import { useTranslation } from 'react-i18next';
import { useSound } from '~/context/SoundContext';
import { useEffect, useRef } from 'react';
import Toast from 'react-native-toast-message';
import { useGroupInvitations } from '~/hooks/useGroupInvitations';
import { useUnreadNotificationsCount } from '~/hooks/useNotificationCenter';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { isNight } = useTheme();
  const navigation = useNavigation<BottomTabNavigationProp<MainTabParamList>>();
  const { playBackgroundMusic, toggleBackgroundMusic, isMusicEnabled } = useSound();
  const { width } = useWindowDimensions();
  const isMd = width >= 768;
  const { bottom: bottomInset, top: topInset } = useSafeAreaInsets();
  const { data: invitations = [] } = useGroupInvitations();
  const pendingInvitationsCount = invitations.filter((inv: any) => inv.status === 'PENDING').length;
  const { data: unreadNotifications = 0 } = useUnreadNotificationsCount();

  const translateX = useRef(new Animated.Value(width)).current;
  const animationRef = useRef(null);

  useEffect(() => {
    animationRef.current?.play();
  }, []);

  useEffect(() => {
    animationRef.current?.play();

    Animated.timing(translateX, {
      toValue: -600,
      duration: 8000,
      useNativeDriver: true,
    }).start();
  }, []);

  // Lancer la musique au premier rendu
  useEffect(() => {
    playBackgroundMusic();
  }, []);

  // Récupérer les données depuis Zustand au lieu de faire un fetch
  const user = useUserStore((state) => state.user);
  const profile = {
    name: user?.profil?.name || t('home.defaultName'),
    isPremium: isPremiumUser(user?.subscriptionPlan),
    imageUrl: user?.profil?.imageUrl,
    storyCoin: user?.storyCoin || 0,
  };

  // Fonction pour obtenir le nom d'affichage du plan
  const getPlanDisplayName = (planType?: string): string => {
    const planNames: { [key: string]: string } = {
      'EXPLORER': t('plans.explorer'),
      'ADVENTURER': t('plans.adventurer'),
      'LEGEND': t('plans.legend'),
    };

    return planType ? (planNames[planType] ?? '') : '';
  };

  const planName = getPlanDisplayName(user?.subscriptionPlan);
  const groundColor = isNight ? '#2E313F' : '#38A169';
  const groundBorderColor = isNight ? '#44495D' : '#2F855A';

  return (
    <View className="flex-1 relative">
      <View
        className='absolute bottom-0 -left-52 border-4 h-36 rounded-t-full w-[100%] z-10'
        style={{ backgroundColor: groundColor, borderColor: groundBorderColor, bottom: bottomInset }}
      />
      {/* 🌤️ Background animé */}
      <Background isNight={isNight} />
      {/* Chien */}
      {!isNight && (
        <Animated.View
          style={{
            transform: [{ translateX }],
            position: 'absolute',
            bottom: 10 + bottomInset,
            alignSelf: 'center',
            zIndex: 20,
          }}
        >
          <LottieView
            ref={animationRef}
            source={require('../../assets/animations/dog.json')}
            autoPlay
            loop={true}
            style={{ width: 200, height: 200 }}
          />
        </Animated.View>
      )}
      {/* 🌟 Contenu principal au-dessus */}
      <View className="flex-1 items-center w-full absolute left-0 right-0 bottom-0" style={{ top: Platform.OS === 'android' ? topInset : 0 }}>
        <View className="flex flex-row mt-8 md:mt-12 w-full items-center relative">
          {/* Bouton notifications en haut à gauche */}
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications' as never)}
            className="absolute left-0 top-0 z-10"
            style={isMd ? { left: 28 } : { left: 16 }}
          >
            <PlatformBlur
              intensity={90}
              tint={isNight ? 'dark' : 'light'}
              className="p-3 rounded-full overflow-hidden"
              style={{ backgroundColor: isNight ? '#1e293b90' : '#38b6ff10' }}
            >
              <Feather name="bell" size={24} color={isNight ? '#ffffff' : '#334155'} />
            </PlatformBlur>
            {unreadNotifications > 0 && (
              <View className="absolute -top-1 -right-1 bg-red-500 rounded-full min-w-[20px] h-[20px] items-center justify-center px-1">
                <Text className="text-white text-xs font-baloo-bold -mb-[2px]">{unreadNotifications > 99 ? '99+' : unreadNotifications}</Text>
              </View>
            )}
          </TouchableOpacity>
          {/* Bouton musique en haut à droite */}
          <TouchableOpacity
            onPress={toggleBackgroundMusic}
            className="absolute right-0 top-0 z-10"
            style={isMd ? { right: 28 } : { right: 16 }}
          >
            <PlatformBlur
              intensity={90}
              tint={isNight ? 'dark' : 'light'}
              className="p-3 rounded-full overflow-hidden"
              style={{ backgroundColor: isNight ? '#1e293b90' : '#38b6ff10' }}
            >
              <Feather
                name={isMusicEnabled ? 'volume-2' : 'volume-x'}
                size={24}
                color={isNight ? '#ffffff' : '#334155'}
              />
            </PlatformBlur>
          </TouchableOpacity>
          <View className="flex mx-auto mb-2">
            <View
              className='relative w-40 h-40 md:w-60 md:h-60'
              style={{
                borderRadius: 104,
                shadowColor: isNight ? '#FFFFFF' : '#FBBF24',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.5,
                shadowRadius: 20,
                elevation: 10,
                backgroundColor: 'transparent',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Image
                source={profile?.imageUrl ? { uri: profile.imageUrl } : require('../../assets/default-avatar.png')}
                style={{
                  
                  borderRadius: 104,
                  borderWidth: 6,
                  borderColor: isNight ? '#FFFFFF' : '#FACC15',
                }}
                className='absolute bottom-0 left-0 w-40 h-40 md:h-60 md:w-60'
              />
            </View>
          </View>
        </View>
        <Text className={` ${isNight ? "text-[#eaeeff]" : "text-black"} text-3xl md:text-5xl font-baloo-semibold md:pt-4`}>{profile?.name || 'Jean'}</Text>

        <View className='flex-row mt-1 items-center gap-4 self-center mb-4 md:mb-6 md:mt-2'>
          {profile.isPremium && (
            <View>
              <PlatformBlur
                intensity={90}
                tint={isNight ? "dark" : "light"}
                className="py-2 px-4 rounded-2xl overflow-hidden"
                style={{ backgroundColor: isNight ? '#1e293b90' : '#38b6ff10' }}
              >
                <View className="flex-row items-center gap-1">
                  <FontAwesome name="star" size={14} color="#FBBF24" />
                  <Text className={`${isNight ? "text-white" : "text-slate-700"} text-lg md:text-xl text-center font-baloo-semibold ml-1`}>
                    {planName}
                  </Text>
                </View>
              </PlatformBlur>
            </View>
          )}
          <View>
            <PlatformBlur
              intensity={90}
              tint={isNight ? "dark" : "light"}
              className="py-2 px-4 rounded-2xl overflow-hidden"
              style={{ backgroundColor: isNight ? '#1e293b90' : '#38b6ff10' }}
            >
              <Text className={`${isNight ? "text-white" : "text-slate-700"} text-lg md:text-xl md:pt-1 text-center font-baloo-semibold`}>
                {profile?.storyCoin || '0'} {t('home.tokens')}
              </Text>
            </PlatformBlur>
          </View>
        </View>


        {/* TEST TOASTS - À supprimer */}
        {/* <View className='flex-row gap-2 px-4 mb-2'>
          <TouchableOpacity
            onPress={() => Toast.show({ type: 'success', text1: 'Bravo !', text2: 'Action réussie' })}
            className='bg-emerald-500 px-3 py-2 rounded-xl'
          >
            <Text className='text-white font-baloo-bold'>Success</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => Toast.show({ type: 'error', text1: 'Erreur', text2: 'Quelque chose a échoué' })}
            className='bg-red-500 px-3 py-2 rounded-xl'
          >
            <Text className='text-white font-baloo-bold'>Error</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => Toast.show({ type: 'info', text1: 'Info', text2: 'Petit message informatif' })}
            className='bg-blue-500 px-3 py-2 rounded-xl'
          >
            <Text className='text-white font-baloo-bold'>Info</Text>
          </TouchableOpacity>
        </View> */}

        <View className="flex flex-col gap-4 px-4 md:px-8 w-full">
          <View className='flex-row gap-4 md:gap-6 md:mb-2'>
            <HomeButton
              style="half"
              isNight={isNight}
              onPress={() => navigation.navigate('Stories')}
              title={t('home.myStories')}
              description={t('home.myStoriesDesc')}
              icon={<Feather name="book" size={24} color="#334155" />}
            />
            <HomeButton
              style="half"
              isNight={isNight}
              onPress={() => navigation.navigate('GroupScreen')}
              title={t('home.myGroups')}
              description={t('home.myGroupsDesc')}
              icon={<Feather name="users" size={24} color="#334155" />}
              badge={pendingInvitationsCount}
            />
          </View>
          <View className='flex-row gap-4 md:gap-6'>
            <HomeButton
              style="half"

              isNight={isNight}
              onPress={() => navigation.navigate('SharedStories')}
              title={t('home.discover')}
              description={t('home.discoverDesc')}
              icon={<Feather name="globe" size={24} color="#334155" />}
            />
            <HomeButton
              style="half"

              isNight={isNight}
              onPress={() => navigation.navigate('BillingScreen')}
              title={t('home.shop')}
              description={t('home.shopDesc')}
              icon={<Feather name="home" size={24} color="#334155" />}
            />
          </View>
        </View>
        {isNight && (
          <View
            style={{
              position: 'absolute',
              bottom: 24 + bottomInset,
              right: 10,
              zIndex: 100,
            }}
          >
            <LottieView
              source={require('../../assets/animations/sleepyDog.json')}
              autoPlay
              loop={true}
              style={{ width: 150, height: 150 }}
            />
          </View>
        )}
      </View>
    </View>
  );

}
